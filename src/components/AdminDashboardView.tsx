import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Plus, ShieldAlert, ShieldCheck, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { OperationType, db, handleFirestoreError } from '../firebase.ts';
import { api, type PlatformStats } from '../services/api.ts';
import type { AppRoute } from './Navbar.tsx';

interface AdminDashboardViewProps {
  onNavigate: (route: AppRoute) => void;
}

const SAFE_COVER_OPTIONS = [
  {
    label: 'Astral Blade Shrine (16:9)',
    url: '/src/assets/images/hero_astral_blade_1797269121630.jpg',
  },
  {
    label: 'Eclipse Citadel (16:9)',
    url: '/src/assets/images/hero_eclipse_chronicles_1797269122286.jpg',
  },
  {
    label: 'Cyber Ronin Poster (3:4)',
    url: '/src/assets/images/poster_cyber_ronin_1797269121398.jpg',
  },
  {
    label: 'Starlight Comet Poster (3:4)',
    url: '/src/assets/images/poster_starlight_academy_1797269122891.jpg',
  },
  {
    label: 'Kurogane Ink Cover (3:4)',
    url: '/src/assets/images/manga_cover_kurogane_1797269123707.jpg',
  },
  {
    label: 'Velvet Labyrinth Cover (3:4)',
    url: '/src/assets/images/manga_cover_velvet_labyrinth_1797269125088.jpg',
  },
];

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64) || `entry-${Date.now()}`
  );
}

export function AdminDashboardView({ onNavigate }: AdminDashboardViewProps) {
  const { user, isAdmin, adminAnime, adminManga, refreshAdminCatalog } = useAuth();
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [tab, setTab] = useState<'overview' | 'anime' | 'manga'>('overview');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Add Anime Form State
  const [animeTitle, setAnimeTitle] = useState('');
  const [animeAlt, setAnimeAlt] = useState('');
  const [animeStudio, setAnimeStudio] = useState('Studio Tsukikage');
  const [animeSynopsis, setAnimeSynopsis] = useState('');
  const [animeProvider, setAnimeProvider] = useState('Crunchyroll');
  const [animeFormat, setAnimeFormat] = useState<'TV' | 'Movie'>('TV');
  const [animeStatus, setAnimeStatus] = useState<'Ongoing' | 'Completed'>('Ongoing');
  const [animeEpisodes, setAnimeEpisodes] = useState(12);
  const [animeCover, setAnimeCover] = useState(SAFE_COVER_OPTIONS[2].url);
  const [animeStreamUrl, setAnimeStreamUrl] = useState(
    'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8'
  );
  const [animeGenre, setAnimeGenre] = useState('Action');
  const [animeHindiAudio, setAnimeHindiAudio] = useState(true);

  // Add Manga Form State
  const [mangaTitle, setMangaTitle] = useState('');
  const [mangaAuthor, setMangaAuthor] = useState('');
  const [mangaPublisher, setMangaPublisher] = useState('MANGA Plus by SHUEISHA');
  const [mangaDesc, setMangaDesc] = useState('');
  const [mangaChapters, setMangaChapters] = useState(1);
  const [mangaCover, setMangaCover] = useState(SAFE_COVER_OPTIONS[4].url);
  const [mangaGenre, setMangaGenre] = useState('Fantasy');
  const [mangaHindi, setMangaHindi] = useState(true);

  useEffect(() => {
    api.getStats().then(setStats).catch(() => {});
  }, []);

  if (!user || !isAdmin) {
    return (
      <div className="max-w-lg mx-auto rounded-2xl border border-rose-500/30 bg-white dark:bg-[#11121E] p-10 text-center space-y-4">
        <ShieldAlert className="w-10 h-10 text-rose-500 mx-auto" />
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Administrator Access Required
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          This dashboard is restricted to authorized ANIMEVERSE administrators verified by role-based access control.
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ view: 'home' })}
          className="h-10 px-5 rounded-xl bg-violet-600 text-white text-sm font-semibold"
        >
          Return Home
        </button>
      </div>
    );
  }

  const handleAddAnime = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!animeTitle.trim() || !animeSynopsis.trim()) return;
    if (!/^https:\/\/.+/i.test(animeStreamUrl.trim())) {
      setStatusMessage('Stream URL must use a valid https:// address.');
      return;
    }
    setSubmitting(true);
    setStatusMessage(null);

    const slug = slugify(animeTitle);
    const audioLanguages = animeHindiAudio ? ['Japanese', 'English', 'Hindi'] : ['Japanese', 'English'];
    const subtitleLanguages = animeHindiAudio ? ['English', 'Hindi'] : ['English'];

    try {
      await setDoc(doc(db, 'catalogAnime', slug), {
        slug,
        title: animeTitle.trim().slice(0, 200),
        altTitle: (animeAlt.trim() || animeTitle.trim()).slice(0, 200),
        synopsis: animeSynopsis.trim().slice(0, 2000),
        studio: animeStudio.trim().slice(0, 120) || 'Licensed Studio',
        releaseYear: 2026,
        rating: 8.8,
        totalEpisodes: Math.max(1, Number(animeEpisodes) || 1),
        format: animeFormat,
        status: animeStatus,
        coverImage: animeCover,
        bannerImage: animeCover,
        licensedProvider: animeProvider.trim().slice(0, 120) || 'Licensed Provider',
        streamUrl: animeStreamUrl.trim().slice(0, 512),
        genres: [animeGenre],
        audioLanguages,
        subtitleLanguages,
        visibility: 'published',
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setAnimeTitle('');
      setAnimeAlt('');
      setAnimeSynopsis('');
      await refreshAdminCatalog();
      setStatusMessage(`Published "${animeTitle}" to the live ANIMEVERSE catalog.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `catalogAnime/${slug}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddManga = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mangaTitle.trim() || !mangaDesc.trim()) return;
    setSubmitting(true);
    setStatusMessage(null);

    const slug = slugify(mangaTitle);
    const languages = mangaHindi ? ['English', 'Hindi'] : ['English'];

    try {
      await setDoc(doc(db, 'catalogManga', slug), {
        slug,
        title: mangaTitle.trim().slice(0, 200),
        altTitle: mangaTitle.trim().slice(0, 200),
        author: (mangaAuthor.trim() || 'Licensed Author').slice(0, 120),
        artist: (mangaAuthor.trim() || 'Licensed Artist').slice(0, 120),
        description: mangaDesc.trim().slice(0, 2000),
        status: 'Ongoing',
        latestChapter: Math.max(1, Number(mangaChapters) || 1),
        coverImage: mangaCover,
        publisher: mangaPublisher.trim().slice(0, 120) || 'MANGA Plus',
        genres: [mangaGenre],
        languages,
        visibility: 'published',
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setMangaTitle('');
      setMangaAuthor('');
      setMangaDesc('');
      await refreshAdminCatalog();
      setStatusMessage(`Published "${mangaTitle}" to the live Manga catalog.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `catalogManga/${slug}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteAdminDoc = async (collectionName: 'catalogAnime' | 'catalogManga', id: string) => {
    try {
      await deleteDoc(doc(db, collectionName, id));
      await refreshAdminCatalog();
      setStatusMessage(`Removed "${id}" from ${collectionName}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `${collectionName}/${id}`);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-6">
        <div>
          <p className="text-xs font-medium text-sky-600 dark:text-sky-400 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            Verified Administrator Console
          </p>
          <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
            Platform Management
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Publish authorized anime metadata, manage licensed stream sources, and add simulpub manga titles.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-white/6 self-start sm:self-auto">
          {([
            { id: 'overview', label: 'Overview' },
            { id: 'anime', label: 'Manage Anime' },
            { id: 'manga', label: 'Manage Manga' },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === t.id
                  ? 'bg-white dark:bg-violet-600 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {statusMessage && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
          {statusMessage}
        </div>
      )}

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Anime Titles', value: (stats?.totalAnime || 0) + adminAnime.length },
              { label: 'Published Episodes', value: (stats?.totalEpisodes || 0) + adminAnime.length },
              { label: 'Total Manga Series', value: (stats?.totalManga || 0) + adminManga.length },
              { label: 'Weekly Scheduled Drops', value: stats?.totalScheduledDrops || 0 },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] p-5"
              >
                <p className="text-xs text-slate-500 dark:text-slate-400">{kpi.label}</p>
                <p className="font-mono text-3xl font-bold text-slate-900 dark:text-white mt-2 tabular-nums">
                  {kpi.value}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Authorized Content Partners & Licensors
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {(stats?.licensedProviders || []).join(' · ')}
            </p>
          </div>
        </div>
      )}

      {tab === 'anime' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddAnime}
            className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Add Licensed Anime Metadata
            </h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <input
                required
                type="text"
                value={animeTitle}
                onChange={(e) => setAnimeTitle(e.target.value)}
                placeholder="Anime Title"
                className="h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0C14] text-sm text-slate-900 dark:text-white"
              />
              <input
                type="text"
                value={animeAlt}
                onChange={(e) => setAnimeAlt(e.target.value)}
                placeholder="Japanese / Alternative Title"
                className="h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0C14] text-sm text-slate-900 dark:text-white"
              />
            </div>

            <textarea
              required
              rows={3}
              value={animeSynopsis}
              onChange={(e) => setAnimeSynopsis(e.target.value)}
              placeholder="Official synopsis..."
              className="w-full p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0C14] text-sm text-slate-900 dark:text-white"
            />

            <div className="grid sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={animeStudio}
                onChange={(e) => setAnimeStudio(e.target.value)}
                placeholder="Animation Studio"
                className="h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0C14] text-sm text-slate-900 dark:text-white"
              />
              <input
                type="text"
                value={animeProvider}
                onChange={(e) => setAnimeProvider(e.target.value)}
                placeholder="Licensed Provider"
                className="h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0C14] text-sm text-slate-900 dark:text-white"
              />
              <input
                type="number"
                min={1}
                max={2000}
                value={animeEpisodes}
                onChange={(e) => setAnimeEpisodes(Number(e.target.value))}
                placeholder="Episodes"
                className="h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0C14] text-sm text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <select
                value={animeFormat}
                onChange={(e) => setAnimeFormat(e.target.value as 'TV' | 'Movie')}
                className="h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0C14] text-sm text-slate-900 dark:text-white"
              >
                <option value="TV">TV Series</option>
                <option value="Movie">Movie</option>
              </select>
              <select
                value={animeStatus}
                onChange={(e) => setAnimeStatus(e.target.value as 'Ongoing' | 'Completed')}
                className="h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0C14] text-sm text-slate-900 dark:text-white"
              >
                <option value="Ongoing">Ongoing</option>
                <option value="Completed">Completed</option>
              </select>
              <select
                value={animeGenre}
                onChange={(e) => setAnimeGenre(e.target.value)}
                className="h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0C14] text-sm text-slate-900 dark:text-white"
              >
                {['Action', 'Adventure', 'Fantasy', 'Isekai', 'Romance', 'Mystery', 'Thriller', 'Sports'].map(
                  (g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  )
                )}
              </select>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <select
                value={animeCover}
                onChange={(e) => setAnimeCover(e.target.value)}
                className="h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0C14] text-sm text-slate-900 dark:text-white"
              >
                {SAFE_COVER_OPTIONS.map((opt) => (
                  <option key={opt.url} value={opt.url}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <input
                type="url"
                required
                value={animeStreamUrl}
                onChange={(e) => setAnimeStreamUrl(e.target.value)}
                placeholder="Authorized HLS (.m3u8) or MP4 URL"
                className="h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0C14] text-sm text-slate-900 dark:text-white"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={animeHindiAudio}
                onChange={(e) => setAnimeHindiAudio(e.target.checked)}
                className="accent-violet-600"
              />
              Includes licensed Hindi Dub & Hindi Subtitles
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="h-10 px-5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              Publish Anime to Firestore
            </button>
          </form>

          <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Admin-Added Anime ({adminAnime.length})
            </h2>
            {adminAnime.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No custom Firestore anime entries published yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {adminAnime.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-white/8"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                        {a.title}
                      </p>
                      <p className="text-xs text-slate-500">
                        {a.format} · {a.licensedProvider}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteAdminDoc('catalogAnime', a.id)}
                      className="text-slate-400 hover:text-rose-500 p-2"
                      aria-label={`Delete ${a.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'manga' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddManga}
            className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Add Licensed Manga Metadata
            </h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <input
                required
                type="text"
                value={mangaTitle}
                onChange={(e) => setMangaTitle(e.target.value)}
                placeholder="Manga Title"
                className="h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0C14] text-sm text-slate-900 dark:text-white"
              />
              <input
                required
                type="text"
                value={mangaAuthor}
                onChange={(e) => setMangaAuthor(e.target.value)}
                placeholder="Author / Mangaka"
                className="h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0C14] text-sm text-slate-900 dark:text-white"
              />
            </div>

            <textarea
              required
              rows={3}
              value={mangaDesc}
              onChange={(e) => setMangaDesc(e.target.value)}
              placeholder="Series description..."
              className="w-full p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0C14] text-sm text-slate-900 dark:text-white"
            />

            <div className="grid sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={mangaPublisher}
                onChange={(e) => setMangaPublisher(e.target.value)}
                placeholder="Publisher"
                className="h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0C14] text-sm text-slate-900 dark:text-white"
              />
              <select
                value={mangaGenre}
                onChange={(e) => setMangaGenre(e.target.value)}
                className="h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0C14] text-sm text-slate-900 dark:text-white"
              >
                {['Action', 'Fantasy', 'Mystery', 'Romance', 'Adventure', 'Thriller'].map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                max={2000}
                value={mangaChapters}
                onChange={(e) => setMangaChapters(Number(e.target.value))}
                className="h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0C14] text-sm text-slate-900 dark:text-white font-mono"
              />
            </div>

            <select
              value={mangaCover}
              onChange={(e) => setMangaCover(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0C14] text-sm text-slate-900 dark:text-white"
            >
              {SAFE_COVER_OPTIONS.map((opt) => (
                <option key={opt.url} value={opt.url}>
                  {opt.label}
                </option>
              ))}
            </select>

            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={mangaHindi}
                onChange={(e) => setMangaHindi(e.target.checked)}
                className="accent-violet-600"
              />
              Includes licensed Hindi (हिन्दी) edition
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="h-10 px-5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              Publish Manga to Firestore
            </button>
          </form>

          <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Admin-Added Manga ({adminManga.length})
            </h2>
            {adminManga.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No custom Firestore manga entries published yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {adminManga.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-white/8"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                        {m.title}
                      </p>
                      <p className="text-xs text-slate-500">
                        {m.author} · {m.publisher}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteAdminDoc('catalogManga', m.id)}
                      className="text-slate-400 hover:text-rose-500 p-2"
                      aria-label={`Delete ${m.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
