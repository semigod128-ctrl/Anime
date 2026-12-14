import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
  signInWithGoogle,
  signOutUser,
} from '../firebase.ts';
import type {
  AnimeItem,
  AudioLanguage,
  DayOfWeek,
  LibraryEntry,
  MangaItem,
  MangaLanguage,
  ReadingProgressRecord,
  ReminderRecord,
  SubtitleLanguage,
  WatchHistoryRecord,
} from '../types/media.ts';

export interface UserProfileData {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: 'user' | 'admin';
  preferredAudio: AudioLanguage;
  preferredSubtitles: SubtitleLanguage | 'Off';
  preferredMangaLang: MangaLanguage;
  theme: 'dark' | 'light';
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfileData | null;
  authReady: boolean;
  isAdmin: boolean;
  authError: string | null;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  updateProfilePrefs: (updates: Partial<Pick<UserProfileData, 'displayName' | 'preferredAudio' | 'preferredSubtitles' | 'preferredMangaLang' | 'theme'>>) => Promise<void>;
  library: LibraryEntry[];
  watchHistory: WatchHistoryRecord[];
  readingProgress: ReadingProgressRecord[];
  reminders: ReminderRecord[];
  adminAnime: AnimeItem[];
  adminManga: MangaItem[];
  toggleLibraryItem: (item: {
    itemId: string;
    mediaType: 'anime' | 'manga';
    listType: 'watchlist' | 'favorite' | 'completed' | 'saved_manga';
    title: string;
    coverImage: string;
  }) => Promise<boolean>;
  isInLibrary: (itemId: string, listType: LibraryEntry['listType']) => boolean;
  saveWatchProgress: (entry: Omit<WatchHistoryRecord, 'id' | 'userId' | 'updatedAt'>) => Promise<void>;
  saveReadingProgress: (entry: Omit<ReadingProgressRecord, 'id' | 'userId' | 'updatedAt'>) => Promise<void>;
  toggleReminder: (item: {
    scheduleId: string;
    title: string;
    mediaType: 'anime' | 'manga';
    releaseDay: DayOfWeek;
  }) => Promise<boolean>;
  hasReminder: (scheduleId: string) => boolean;
  refreshAdminCatalog: () => Promise<void>;
}

const ADMIN_EMAIL = 'semigod128@gmail.com';
const GUEST_STORAGE_KEY = 'animeverse_guest_state_v1';

const AuthContext = createContext<AuthContextValue | null>(null);

interface GuestState {
  library: LibraryEntry[];
  watchHistory: WatchHistoryRecord[];
  readingProgress: ReadingProgressRecord[];
  reminders: ReminderRecord[];
}

function loadGuestState(): GuestState {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) return { library: [], watchHistory: [], readingProgress: [], reminders: [] };
    const parsed = JSON.parse(raw) as Partial<GuestState>;
    return {
      library: Array.isArray(parsed.library) ? parsed.library : [],
      watchHistory: Array.isArray(parsed.watchHistory) ? parsed.watchHistory : [],
      readingProgress: Array.isArray(parsed.readingProgress) ? parsed.readingProgress : [],
      reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
    };
  } catch {
    return { library: [], watchHistory: [], readingProgress: [], reminders: [] };
  }
}

function saveGuestState(state: GuestState) {
  try {
    localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

function safeDocId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120) || 'item';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [library, setLibrary] = useState<LibraryEntry[]>(() => loadGuestState().library);
  const [watchHistory, setWatchHistory] = useState<WatchHistoryRecord[]>(() => loadGuestState().watchHistory);
  const [readingProgress, setReadingProgress] = useState<ReadingProgressRecord[]>(
    () => loadGuestState().readingProgress
  );
  const [reminders, setReminders] = useState<ReminderRecord[]>(() => loadGuestState().reminders);
  const [adminAnime, setAdminAnime] = useState<AnimeItem[]>([]);
  const [adminManga, setAdminManga] = useState<MangaItem[]>([]);

  const refreshAdminCatalog = useCallback(async () => {
    try {
      const animeQ = query(
        collection(db, 'catalogAnime'),
        where('visibility', '==', 'published'),
        limit(25)
      );
      const animeSnap = await getDocs(animeQ);
      const loadedAnime: AnimeItem[] = animeSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: data.slug || d.id,
          title: data.title,
          altTitle: data.altTitle || data.title,
          synopsis: data.synopsis,
          genres: Array.isArray(data.genres) ? data.genres : ['Action'],
          releaseYear: Number(data.releaseYear) || 2026,
          studio: data.studio || 'Licensed Studio',
          rating: Number(data.rating) || 8.5,
          status: data.status === 'Completed' ? 'Completed' : 'Ongoing',
          format: data.format === 'Movie' ? 'Movie' : 'TV',
          totalEpisodes: Number(data.totalEpisodes) || 1,
          popularity: 90,
          coverImage: data.coverImage,
          bannerImage: data.bannerImage || data.coverImage,
          licensedProvider: data.licensedProvider || 'Licensed Provider',
          audioLanguages: Array.isArray(data.audioLanguages) ? data.audioLanguages : ['Japanese'],
          subtitleLanguages: Array.isArray(data.subtitleLanguages) ? data.subtitleLanguages : ['English'],
          latestEpisodeUpdatedAt: new Date().toISOString(),
          episodes: [
            {
              id: `${d.id}-ep-1`,
              episodeNumber: 1,
              title: 'Episode 1 — Premier Broadcast',
              synopsis: data.synopsis,
              durationSeconds: 1440,
              airedAt: new Date().toISOString(),
              thumbnail: data.bannerImage || data.coverImage,
              videoSources: (Array.isArray(data.audioLanguages) ? data.audioLanguages : ['Japanese']).map(
                (lang: AudioLanguage) => ({
                  language: lang,
                  hlsUrl: String(data.streamUrl || '').endsWith('.m3u8') ? data.streamUrl : undefined,
                  mp4Url: String(data.streamUrl || '').endsWith('.mp4')
                    ? data.streamUrl
                    : 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
                  qualities: ['Auto', '1080p', '720p'],
                  provider: data.licensedProvider || 'Licensed Provider',
                  licenseNote: 'Administrator-authorized licensed video stream',
                })
              ),
              subtitles: (Array.isArray(data.subtitleLanguages) ? data.subtitleLanguages : ['English']).map(
                (lang: SubtitleLanguage) => ({
                  language: lang,
                  langCode: lang === 'Hindi' ? 'hi' : 'en',
                  vttUrl: `/api/anime/${encodeURIComponent(data.slug || d.id)}/episodes/1/subtitles/${lang === 'Hindi' ? 'hi' : 'en'}.vtt`,
                })
              ),
            },
          ],
          source: 'admin',
        };
      });
      setAdminAnime(loadedAnime);

      const mangaQ = query(
        collection(db, 'catalogManga'),
        where('visibility', '==', 'published'),
        limit(25)
      );
      const mangaSnap = await getDocs(mangaQ);
      const loadedManga: MangaItem[] = mangaSnap.docs.map((d) => {
        const data = d.data();
        const langs: MangaLanguage[] = Array.isArray(data.languages) ? data.languages : ['English'];
        return {
          id: data.slug || d.id,
          title: data.title,
          altTitle: data.altTitle || data.title,
          author: data.author || 'Creator',
          artist: data.artist || data.author || 'Creator',
          description: data.description,
          genres: Array.isArray(data.genres) ? data.genres : ['Action'],
          status: data.status === 'Completed' ? 'Completed' : 'Ongoing',
          rating: 8.8,
          popularity: 88,
          latestChapter: Number(data.latestChapter) || 1,
          updatedAt: new Date().toISOString(),
          coverImage: data.coverImage,
          publisher: data.publisher || 'Licensed Publisher',
          languages: langs,
          chapters: [
            {
              chapterNumber: 1,
              title: 'Chapter 1 — Official Premiere',
              publishedAt: new Date().toISOString(),
              languages: langs,
              pagesByLanguage: {
                English: [
                  {
                    pageNumber: 1,
                    sceneTitle: `${data.title} — Chapter 1`,
                    artVariant: 'cover-crop',
                    coverRef: data.coverImage,
                    panels: [
                      {
                        id: 'adm-1',
                        caption: `PUBLISHED BY ${String(data.publisher || 'ANIMEVERSE').toUpperCase()}`,
                        dialogue: data.description,
                        mood: 'dramatic',
                      },
                    ],
                  },
                ],
                ...(langs.includes('Hindi')
                  ? {
                      Hindi: [
                        {
                          pageNumber: 1,
                          sceneTitle: `${data.title} — अध्याय 1`,
                          artVariant: 'cover-crop',
                          coverRef: data.coverImage,
                          panels: [
                            {
                              id: 'adm-h1',
                              caption: 'आधिकारिक हिंदी संस्करण',
                              dialogue: data.description,
                              mood: 'dramatic',
                            },
                          ],
                        },
                      ],
                    }
                  : {}),
              },
            },
          ],
          source: 'admin',
        };
      });
      setAdminManga(loadedManga);
    } catch {
      // Public catalog queries may return empty before admin adds docs; do not crash UI
    }
  }, []);

  useEffect(() => {
    refreshAdminCatalog();
  }, [refreshAdminCatalog]);

  const loadUserCollections = useCallback(async (uid: string) => {
    try {
      const libSnap = await getDocs(
        query(collection(db, 'users', uid, 'library'), where('userId', '==', uid), limit(100))
      );
      setLibrary(
        libSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<LibraryEntry, 'id'>),
        }))
      );

      const watchSnap = await getDocs(
        query(collection(db, 'users', uid, 'watchHistory'), where('userId', '==', uid), limit(60))
      );
      const watches = watchSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          userId: data.userId,
          animeId: data.animeId,
          animeTitle: data.animeTitle,
          coverImage: data.coverImage,
          episodeNumber: data.episodeNumber,
          episodeTitle: data.episodeTitle,
          progressSeconds: data.progressSeconds,
          durationSeconds: data.durationSeconds,
          completed: Boolean(data.completed),
          updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : new Date().toISOString(),
        } as WatchHistoryRecord;
      });
      watches.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
      setWatchHistory(watches);

      const readSnap = await getDocs(
        query(collection(db, 'users', uid, 'readingProgress'), where('userId', '==', uid), limit(60))
      );
      const reads = readSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          userId: data.userId,
          mangaId: data.mangaId,
          mangaTitle: data.mangaTitle,
          coverImage: data.coverImage,
          chapterNumber: data.chapterNumber,
          pageNumber: data.pageNumber,
          totalPages: data.totalPages,
          bookmarked: Boolean(data.bookmarked),
          language: data.language === 'Hindi' ? 'Hindi' : 'English',
          updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : new Date().toISOString(),
        } as ReadingProgressRecord;
      });
      reads.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
      setReadingProgress(reads);

      const remSnap = await getDocs(
        query(collection(db, 'users', uid, 'reminders'), where('userId', '==', uid), limit(50))
      );
      setReminders(
        remSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            scheduleId: data.scheduleId,
            title: data.title,
            mediaType: data.mediaType,
            releaseDay: data.releaseDay,
          } as ReminderRecord;
        })
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, `users/${uid}`);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setProfile(null);
        setIsAdmin(false);
        const guest = loadGuestState();
        setLibrary(guest.library);
        setWatchHistory(guest.watchHistory);
        setReadingProgress(guest.readingProgress);
        setReminders(guest.reminders);
        setAuthReady(true);
        return;
      }

      try {
        const userRef = doc(db, 'users', firebaseUser.uid);
        const snap = await getDoc(userRef);
        const isPrimaryAdmin =
          Boolean(firebaseUser.emailVerified) &&
          (firebaseUser.email || '').toLowerCase() === ADMIN_EMAIL;

        let adminFlag = isPrimaryAdmin;
        if (!adminFlag) {
          try {
            const adminDoc = await getDoc(doc(db, 'admins', firebaseUser.uid));
            if (adminDoc.exists()) adminFlag = true;
          } catch {
            adminFlag = false;
          }
        }
        setIsAdmin(adminFlag);

        if (!snap.exists()) {
          const newProfile: UserProfileData = {
            uid: firebaseUser.uid,
            email: (firebaseUser.email || 'user@animeverse.app').slice(0, 254),
            displayName: (firebaseUser.displayName || 'Anime Fan').slice(0, 80),
            photoURL: (firebaseUser.photoURL || '').slice(0, 512),
            role: 'user',
            preferredAudio: 'Japanese',
            preferredSubtitles: 'English',
            preferredMangaLang: 'English',
            theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
          };
          await setDoc(userRef, {
            ...newProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setProfile({ ...newProfile, role: adminFlag ? 'admin' : 'user' });
        } else {
          const data = snap.data();
          setProfile({
            uid: data.uid,
            email: data.email,
            displayName: data.displayName,
            photoURL: data.photoURL,
            role: adminFlag ? 'admin' : data.role === 'admin' ? 'admin' : 'user',
            preferredAudio: data.preferredAudio || 'Japanese',
            preferredSubtitles: data.preferredSubtitles || 'English',
            preferredMangaLang: data.preferredMangaLang || 'English',
            theme: data.theme === 'light' ? 'light' : 'dark',
          });
        }

        await loadUserCollections(firebaseUser.uid);
      } catch (err) {
        console.error('Auth sync error:', err);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, [loadUserCollections]);

  const loginWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign in with Google.');
    }
  };

  const logout = async () => {
    setAuthError(null);
    await signOutUser();
  };

  const updateProfilePrefs: AuthContextValue['updateProfilePrefs'] = async (updates) => {
    if (!user || !profile) return;
    const sanitized = {
      displayName: (updates.displayName ?? profile.displayName).trim().slice(0, 80) || 'Anime Fan',
      photoURL: (profile.photoURL || '').slice(0, 512),
      preferredAudio: updates.preferredAudio ?? profile.preferredAudio,
      preferredSubtitles: updates.preferredSubtitles ?? profile.preferredSubtitles,
      preferredMangaLang: updates.preferredMangaLang ?? profile.preferredMangaLang,
      theme: updates.theme ?? profile.theme,
      updatedAt: serverTimestamp(),
    };

    try {
      await updateDoc(doc(db, 'users', user.uid), sanitized);
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              displayName: sanitized.displayName,
              preferredAudio: sanitized.preferredAudio,
              preferredSubtitles: sanitized.preferredSubtitles,
              preferredMangaLang: sanitized.preferredMangaLang,
              theme: sanitized.theme,
            }
          : prev
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const isInLibrary = useCallback(
    (itemId: string, listType: LibraryEntry['listType']) =>
      library.some((l) => l.itemId === itemId && l.listType === listType),
    [library]
  );

  const toggleLibraryItem: AuthContextValue['toggleLibraryItem'] = async (item) => {
    const docId = safeDocId(`${item.listType}_${item.itemId}`);
    const exists = library.some((l) => l.itemId === item.itemId && l.listType === item.listType);

    if (!user) {
      const next = exists
        ? library.filter((l) => !(l.itemId === item.itemId && l.listType === item.listType))
        : [
            {
              id: docId,
              userId: 'guest',
              ...item,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
            ...library,
          ];
      setLibrary(next);
      saveGuestState({ library: next, watchHistory, readingProgress, reminders });
      return !exists;
    }

    const ref = doc(db, 'users', user.uid, 'library', docId);
    try {
      if (exists) {
        await deleteDoc(ref);
        setLibrary((prev) => prev.filter((l) => l.id !== docId));
        return false;
      } else {
        const payload = {
          userId: user.uid,
          itemId: safeDocId(item.itemId),
          mediaType: item.mediaType,
          listType: item.listType,
          title: item.title.slice(0, 200),
          coverImage: item.coverImage.slice(0, 512),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(ref, payload);
        setLibrary((prev) => [
          {
            id: docId,
            userId: user.uid,
            itemId: payload.itemId,
            mediaType: payload.mediaType,
            listType: payload.listType,
            title: payload.title,
            coverImage: payload.coverImage,
            updatedAt: new Date().toISOString(),
          },
          ...prev.filter((l) => l.id !== docId),
        ]);
        return true;
      }
    } catch (err) {
      handleFirestoreError(err, exists ? OperationType.DELETE : OperationType.CREATE, `users/${user.uid}/library/${docId}`);
    }
  };

  const saveWatchProgress: AuthContextValue['saveWatchProgress'] = async (entry) => {
    const docId = safeDocId(`${entry.animeId}_ep_${entry.episodeNumber}`);
    const nowIso = new Date().toISOString();

    if (!user) {
      const record: WatchHistoryRecord = {
        id: docId,
        userId: 'guest',
        ...entry,
        updatedAt: nowIso,
      };
      const next = [record, ...watchHistory.filter((w) => w.id !== docId)].slice(0, 40);
      setWatchHistory(next);
      saveGuestState({ library, watchHistory: next, readingProgress, reminders });
      return;
    }

    const ref = doc(db, 'users', user.uid, 'watchHistory', docId);
    const existing = watchHistory.find((w) => w.id === docId);

    try {
      if (existing) {
        await updateDoc(ref, {
          episodeNumber: entry.episodeNumber,
          episodeTitle: entry.episodeTitle.slice(0, 200),
          progressSeconds: Math.max(0, Math.round(entry.progressSeconds)),
          durationSeconds: Math.max(0, Math.round(entry.durationSeconds)),
          completed: Boolean(entry.completed),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          userId: user.uid,
          animeId: safeDocId(entry.animeId),
          animeTitle: entry.animeTitle.slice(0, 200),
          coverImage: entry.coverImage.slice(0, 512),
          episodeNumber: entry.episodeNumber,
          episodeTitle: entry.episodeTitle.slice(0, 200),
          progressSeconds: Math.max(0, Math.round(entry.progressSeconds)),
          durationSeconds: Math.max(0, Math.round(entry.durationSeconds)),
          completed: Boolean(entry.completed),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setWatchHistory((prev) => [
        { id: docId, userId: user.uid, ...entry, updatedAt: nowIso },
        ...prev.filter((w) => w.id !== docId),
      ]);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/watchHistory/${docId}`);
    }
  };

  const saveReadingProgress: AuthContextValue['saveReadingProgress'] = async (entry) => {
    const docId = safeDocId(`${entry.mangaId}_ch_${entry.chapterNumber}`);
    const nowIso = new Date().toISOString();

    if (!user) {
      const record: ReadingProgressRecord = {
        id: docId,
        userId: 'guest',
        ...entry,
        updatedAt: nowIso,
      };
      const next = [record, ...readingProgress.filter((r) => r.id !== docId)].slice(0, 40);
      setReadingProgress(next);
      saveGuestState({ library, watchHistory, readingProgress: next, reminders });
      return;
    }

    const ref = doc(db, 'users', user.uid, 'readingProgress', docId);
    const existing = readingProgress.find((r) => r.id === docId);

    try {
      if (existing) {
        await updateDoc(ref, {
          chapterNumber: entry.chapterNumber,
          pageNumber: entry.pageNumber,
          totalPages: entry.totalPages,
          bookmarked: Boolean(entry.bookmarked),
          language: entry.language,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          userId: user.uid,
          mangaId: safeDocId(entry.mangaId),
          mangaTitle: entry.mangaTitle.slice(0, 200),
          coverImage: entry.coverImage.slice(0, 512),
          chapterNumber: entry.chapterNumber,
          pageNumber: entry.pageNumber,
          totalPages: entry.totalPages,
          bookmarked: Boolean(entry.bookmarked),
          language: entry.language,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setReadingProgress((prev) => [
        { id: docId, userId: user.uid, ...entry, updatedAt: nowIso },
        ...prev.filter((r) => r.id !== docId),
      ]);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/readingProgress/${docId}`);
    }
  };

  const hasReminder = useCallback(
    (scheduleId: string) => reminders.some((r) => r.scheduleId === scheduleId),
    [reminders]
  );

  const toggleReminder: AuthContextValue['toggleReminder'] = async (item) => {
    const docId = safeDocId(item.scheduleId);
    const exists = reminders.some((r) => r.scheduleId === item.scheduleId);

    if (!user) {
      const next = exists
        ? reminders.filter((r) => r.scheduleId !== item.scheduleId)
        : [{ id: docId, ...item }, ...reminders];
      setReminders(next);
      saveGuestState({ library, watchHistory, readingProgress, reminders: next });
      return !exists;
    }

    const ref = doc(db, 'users', user.uid, 'reminders', docId);
    try {
      if (exists) {
        await deleteDoc(ref);
        setReminders((prev) => prev.filter((r) => r.scheduleId !== item.scheduleId));
        return false;
      } else {
        await setDoc(ref, {
          userId: user.uid,
          scheduleId: docId,
          title: item.title.slice(0, 200),
          mediaType: item.mediaType,
          releaseDay: item.releaseDay,
          createdAt: serverTimestamp(),
        });
        setReminders((prev) => [{ id: docId, ...item }, ...prev.filter((r) => r.id !== docId)]);
        return true;
      }
    } catch (err) {
      handleFirestoreError(err, exists ? OperationType.DELETE : OperationType.CREATE, `users/${user.uid}/reminders/${docId}`);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        isAdmin,
        authError,
        loginWithGoogle,
        logout,
        updateProfilePrefs,
        library,
        watchHistory,
        readingProgress,
        reminders,
        adminAnime,
        adminManga,
        toggleLibraryItem,
        isInLibrary,
        saveWatchProgress,
        saveReadingProgress,
        toggleReminder,
        hasReminder,
        refreshAdminCatalog,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
