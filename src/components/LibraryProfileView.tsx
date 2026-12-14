import {
  Bell,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Clock,
  Heart,
  LogOut,
  Play,
  Save,
  Trash2,
  User,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { useTheme } from '../context/ThemeContext.tsx';
import type { AudioLanguage, MangaLanguage, SubtitleLanguage } from '../types/media.ts';
import type { AppRoute } from './Navbar.tsx';
import { ResilientImage } from './ResilientImage.tsx';

interface LibraryProfileViewProps {
  initialTab?: string;
  onNavigate: (route: AppRoute) => void;
}

type LibraryTab =
  | 'continue'
  | 'watchlist'
  | 'favorites'
  | 'recent'
  | 'reading'
  | 'saved_manga'
  | 'completed'
  | 'reminders'
  | 'settings';

export function LibraryProfileView({ initialTab, onNavigate }: LibraryProfileViewProps) {
  const {
    user,
    profile,
    isAdmin,
    authError,
    loginWithGoogle,
    logout,
    updateProfilePrefs,
    library,
    watchHistory,
    readingProgress,
    reminders,
    toggleLibraryItem,
    toggleReminder,
    saveWatchProgress,
  } = useAuth();
  const { theme, setTheme } = useTheme();

  const [activeTab, setActiveTab] = useState<LibraryTab>(
    (initialTab as LibraryTab) || 'continue'
  );
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [prefAudio, setPrefAudio] = useState<AudioLanguage>(profile?.preferredAudio || 'Japanese');
  const [prefSub, setPrefSub] = useState<SubtitleLanguage | 'Off'>(
    profile?.preferredSubtitles || 'English'
  );
  const [prefManga, setPrefManga] = useState<MangaLanguage>(
    profile?.preferredMangaLang || 'English'
  );
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
      setPrefAudio(profile.preferredAudio);
      setPrefSub(profile.preferredSubtitles);
      setPrefManga(profile.preferredMangaLang);
    }
  }, [profile]);

  const handleSavePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingPrefs(true);
    setSaveFeedback(null);
    try {
      await updateProfilePrefs({
        displayName,
        preferredAudio: prefAudio,
        preferredSubtitles: prefSub,
        preferredMangaLang: prefManga,
        theme,
      });
      setSaveFeedback('Preferences saved to your cloud profile.');
    } catch {
      setSaveFeedback('Unable to save preferences right now.');
    } finally {
      setSavingPrefs(false);
    }
  };

  const continueWatching = watchHistory.filter((w) => !w.completed);
  const watchlistItems = library.filter((l) => l.listType === 'watchlist');
  const favoriteItems = library.filter((l) => l.listType === 'favorite');
  const savedMangaItems = library.filter((l) => l.listType === 'saved_manga');
  const completedAnimeItems = library.filter((l) => l.listType === 'completed');

  const tabs: { id: LibraryTab; label: string; count?: number }[] = [
    { id: 'continue', label: 'Continue Watching', count: continueWatching.length },
    { id: 'watchlist', label: 'Watchlist', count: watchlistItems.length },
    { id: 'favorites', label: 'Favorites', count: favoriteItems.length },
    { id: 'recent', label: 'Recently Watched', count: watchHistory.length },
    { id: 'reading', label: 'Reading History', count: readingProgress.length },
    { id: 'saved_manga', label: 'Saved Manga', count: savedMangaItems.length },
    { id: 'completed', label: 'Completed Anime', count: completedAnimeItems.length },
    { id: 'reminders', label: 'Reminders', count: reminders.length },
    { id: 'settings', label: 'Profile & Settings' },
  ];

  return (
    <div className="space-y-8">
      {/* Account Summary Header */}
      <section className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          {profile?.photoURL ? (
            <img
              src={profile.photoURL}
              alt={profile.displayName}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-2xl object-cover border border-slate-200 dark:border-white/15"
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-violet-600/15 text-violet-600 dark:text-violet-400 flex items-center justify-center">
              <User className="w-7 h-7" />
            </div>
          )}

          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              {user ? profile?.displayName || 'ANIMEVERSE Member' : 'Personal Library (Guest Mode)'}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              {user
                ? `${profile?.email || user.email} · ${isAdmin ? 'Administrator Account' : 'Cloud Sync Active'}`
                : 'Sign in with Google to sync your watchlist, watch history, reading progress, and reminders across devices.'}
            </p>
            {authError && <p className="text-xs text-rose-500 mt-1">{authError}</p>}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {user ? (
            <>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'admin' })}
                  className="h-10 px-4 rounded-xl border border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300 text-xs font-semibold hover:bg-sky-500/20 whitespace-nowrap"
                >
                  Open Admin Dashboard
                </button>
              )}
              <button
                type="button"
                onClick={logout}
                className="h-10 px-4 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-rose-500 hover:text-rose-500 flex items-center gap-2 whitespace-nowrap"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={loginWithGoogle}
              className="h-11 px-5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              Sign in with Google
            </button>
          )}
        </div>
      </section>

      {/* Personal Watch & Reading Stats Summary */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Episodes Tracked', value: watchHistory.length },
          {
            label: 'Est. Hours Watched',
            value: (
              watchHistory.reduce((acc, w) => acc + (w.progressSeconds || 0), 0) / 3600
            ).toFixed(1),
          },
          { label: 'Manga Chapters Read', value: readingProgress.length },
          { label: 'Saved Library Items', value: library.length },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] px-5 py-4"
          >
            <p className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</p>
            <p className="font-mono text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
              {stat.value}
            </p>
          </div>
        ))}
      </section>

      {/* Library Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-slate-200 dark:border-white/10">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-2.5 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-violet-600 text-violet-700 dark:text-white font-semibold'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {tab.label}
            {typeof tab.count === 'number' && (
              <span className="ml-1.5 font-mono text-xs opacity-70 tabular-nums">
                ({tab.count})
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'continue' && (
        <section>
          {continueWatching.length === 0 ? (
            <EmptyLibraryState
              title="No episodes in progress"
              subtitle="Start watching any licensed anime episode and your resume timestamp will appear here."
              cta="Browse Anime"
              onAction={() => onNavigate({ view: 'anime' })}
            />
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {continueWatching.map((entry) => {
                const pct =
                  entry.durationSeconds > 0
                    ? Math.min(100, Math.round((entry.progressSeconds / entry.durationSeconds) * 100))
                    : 0;
                return (
                  <article
                    key={entry.id}
                    onClick={() =>
                      onNavigate({
                        view: 'watch',
                        animeId: entry.animeId,
                        episode: entry.episodeNumber,
                      })
                    }
                    className="group cursor-pointer rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] overflow-hidden hover:border-violet-500/60 transition-colors"
                  >
                    <div className="relative aspect-video">
                      <ResilientImage
                        src={entry.coverImage}
                        alt={entry.animeTitle}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                        <span className="w-11 h-11 rounded-full bg-violet-600/90 text-white flex items-center justify-center">
                          <Play className="w-5 h-5 fill-current ml-0.5" />
                        </span>
                      </div>
                      <div className="absolute inset-x-0 bottom-0 h-1 bg-white/25">
                        <div className="h-full bg-violet-500" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                    <div className="p-4 flex items-end justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <p className="text-xs font-mono text-violet-600 dark:text-violet-400 tabular-nums">
                          EP {entry.episodeNumber} · {pct}% watched
                        </p>
                        <h3 className="font-display text-base font-bold text-slate-900 dark:text-white truncate">
                          {entry.animeTitle}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {entry.episodeTitle}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          saveWatchProgress({
                            animeId: entry.animeId,
                            animeTitle: entry.animeTitle,
                            coverImage: entry.coverImage,
                            episodeNumber: entry.episodeNumber + 1,
                            episodeTitle: `Episode ${entry.episodeNumber + 1}`,
                            progressSeconds: 0,
                            durationSeconds: entry.durationSeconds || 1440,
                            completed: false,
                          });
                        }}
                        className="h-8 px-2.5 rounded-lg border border-violet-500/40 bg-violet-600/10 hover:bg-violet-600 hover:text-white text-violet-600 dark:text-violet-300 font-mono text-xs font-semibold transition-colors shrink-0"
                        title="Increment to next episode"
                      >
                        +1 EP
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {(activeTab === 'watchlist' ||
        activeTab === 'favorites' ||
        activeTab === 'saved_manga' ||
        activeTab === 'completed') && (
        <section>
          {(() => {
            const list =
              activeTab === 'watchlist'
                ? watchlistItems
                : activeTab === 'favorites'
                  ? favoriteItems
                  : activeTab === 'saved_manga'
                    ? savedMangaItems
                    : completedAnimeItems;

            if (list.length === 0) {
              return (
                <EmptyLibraryState
                  title="This list is currently empty"
                  subtitle="Add titles from any anime or manga details page to keep your library organized."
                  cta={activeTab === 'saved_manga' ? 'Explore Manga' : 'Explore Anime'}
                  onAction={() =>
                    onNavigate({ view: activeTab === 'saved_manga' ? 'manga' : 'anime' })
                  }
                />
              );
            }

            return (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
                {list.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] overflow-hidden flex flex-col"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate(
                          item.mediaType === 'anime'
                            ? { view: 'anime-detail', id: item.itemId }
                            : { view: 'manga-detail', id: item.itemId }
                        )
                      }
                      className="aspect-[3/4] overflow-hidden"
                    >
                      <ResilientImage
                        src={item.coverImage}
                        alt={item.title}
                        className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                      />
                    </button>
                    <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400">
                          {item.mediaType}
                        </p>
                        <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white line-clamp-1">
                          {item.title}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          toggleLibraryItem({
                            itemId: item.itemId,
                            mediaType: item.mediaType,
                            listType: item.listType,
                            title: item.title,
                            coverImage: item.coverImage,
                          })
                        }
                        className="text-xs text-slate-500 hover:text-rose-500 flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            );
          })()}
        </section>
      )}

      {activeTab === 'recent' && (
        <section>
          {watchHistory.length === 0 ? (
            <EmptyLibraryState
              title="No watch history yet"
              subtitle="Episodes you play on ANIMEVERSE will be logged here automatically."
              cta="Watch Trending Anime"
              onAction={() => onNavigate({ view: 'anime' })}
            />
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-white/8 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E]">
              {watchHistory.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    onNavigate({ view: 'watch', animeId: item.animeId, episode: item.episodeNumber })
                  }
                  className="w-full p-4 flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-white/[0.04] text-left"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <ResilientImage
                      src={item.coverImage}
                      alt={item.animeTitle}
                      className="w-12 h-16 rounded-lg object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
                        {item.animeTitle}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        EP {item.episodeNumber}: {item.episodeTitle}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {item.completed ? (
                      <span className="inline-flex items-center gap-1 text-emerald-500 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Finished
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        Resume
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === 'reading' && (
        <section>
          {readingProgress.length === 0 ? (
            <EmptyLibraryState
              title="No manga reading history yet"
              subtitle="Open any manga chapter to automatically track your page number and bookmarks."
              cta="Browse Manga"
              onAction={() => onNavigate({ view: 'manga' })}
            />
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-white/8 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E]">
              {readingProgress.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    onNavigate({
                      view: 'manga-reader',
                      mangaId: item.mangaId,
                      chapter: item.chapterNumber,
                    })
                  }
                  className="w-full p-4 flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-white/[0.04] text-left"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <ResilientImage
                      src={item.coverImage}
                      alt={item.mangaTitle}
                      className="w-12 h-16 rounded-lg object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
                        {item.mangaTitle}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                        Chapter {item.chapterNumber} · Page {item.pageNumber}/{item.totalPages} ·{' '}
                        {item.language}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 text-xs font-medium text-violet-600 dark:text-violet-400">
                    {item.bookmarked && <Bookmark className="w-4 h-4 fill-pink-500 text-pink-500" />}
                    <BookOpen className="w-4 h-4" />
                    Continue
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === 'reminders' && (
        <section>
          {reminders.length === 0 ? (
            <EmptyLibraryState
              title="No release reminders set"
              subtitle="Tap Remind Me on any upcoming anime episode or manga chapter in the Daily Schedule."
              cta="Open Daily Schedule"
              onAction={() => onNavigate({ view: 'schedule' })}
            />
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {reminders.map((rem) => (
                <div
                  key={rem.id}
                  className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] p-4 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-mono uppercase text-sky-600 dark:text-sky-400">
                      {rem.releaseDay} · {rem.mediaType}
                    </p>
                    <p className="font-display text-sm font-bold text-slate-900 dark:text-white truncate mt-0.5">
                      {rem.title}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleReminder(rem)}
                    aria-label="Remove reminder"
                    className="w-9 h-9 rounded-xl border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-500 hover:text-rose-500 shrink-0"
                  >
                    <Bell className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === 'settings' && (
        <section className="max-w-2xl rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Profile & Playback Preferences
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Choose your default audio language, subtitles, manga language, and appearance.
          </p>

          <form onSubmit={handleSavePrefs} className="mt-6 space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Display Name
              </label>
              <input
                type="text"
                maxLength={80}
                disabled={!user}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Sign in to customize display name"
                className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0C14] text-sm text-slate-900 dark:text-white disabled:opacity-60"
              />
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Default Audio
                </label>
                <select
                  value={prefAudio}
                  onChange={(e) => setPrefAudio(e.target.value as AudioLanguage)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0C14] text-sm text-slate-900 dark:text-white"
                >
                  <option value="Japanese">Japanese Audio</option>
                  <option value="English">English Dub</option>
                  <option value="Hindi">Hindi Dub</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Default Subtitles
                </label>
                <select
                  value={prefSub}
                  onChange={(e) => setPrefSub(e.target.value as SubtitleLanguage | 'Off')}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0C14] text-sm text-slate-900 dark:text-white"
                >
                  <option value="English">English Subtitles</option>
                  <option value="Hindi">Hindi Subtitles</option>
                  <option value="Off">Off</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Manga Language
                </label>
                <select
                  value={prefManga}
                  onChange={(e) => setPrefManga(e.target.value as MangaLanguage)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0C14] text-sm text-slate-900 dark:text-white"
                >
                  <option value="English">English</option>
                  <option value="Hindi">Hindi (हिन्दी)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Interface Theme
              </label>
              <div className="flex items-center gap-2">
                {(['dark', 'light'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setTheme(mode)}
                    className={`h-10 px-4 rounded-xl border text-xs font-semibold capitalize ${
                      theme === mode
                        ? 'border-violet-500 bg-violet-600 text-white'
                        : 'border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {mode} Mode
                  </button>
                ))}
              </div>
            </div>

            {saveFeedback && (
              <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                {saveFeedback}
              </p>
            )}

            <div className="pt-2">
              {user ? (
                <button
                  type="submit"
                  disabled={savingPrefs}
                  className="h-11 px-5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  {savingPrefs ? 'Saving...' : 'Save Preferences'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={loginWithGoogle}
                  className="h-11 px-5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold flex items-center gap-2"
                >
                  <Heart className="w-4 h-4" />
                  Sign in with Google to Sync Cloud Profile
                </button>
              )}
            </div>
          </form>
        </section>
      )}
    </div>
  );
}

function EmptyLibraryState({
  title,
  subtitle,
  cta,
  onAction,
}: {
  title: string;
  subtitle: string;
  cta: string;
  onAction: () => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] p-12 text-center">
      <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">{title}</h3>
      <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">{subtitle}</p>
      <button
        type="button"
        onClick={onAction}
        className="mt-5 h-10 px-5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold"
      >
        {cta}
      </button>
    </div>
  );
}
