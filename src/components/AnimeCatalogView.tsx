import { Filter, Globe, Search, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../services/api.ts';
import type { AnimeItem } from '../types/media.ts';
import type { AppRoute } from './Navbar.tsx';
import { ResilientImage } from './ResilientImage.tsx';

interface AnimeCatalogViewProps {
  initialGenre?: string;
  initialFormat?: string;
  onNavigate: (route: AppRoute) => void;
}

const GENRE_OPTIONS = [
  'All',
  'Action',
  'Adventure',
  'Romance',
  'Comedy',
  'Fantasy',
  'Isekai',
  'Mystery',
  'Thriller',
  'Sports',
  'Slice of Life',
];

export function AnimeCatalogView({
  initialGenre,
  initialFormat,
  onNavigate,
}: AnimeCatalogViewProps) {
  const { adminAnime } = useAuth();
  const [searchText, setSearchText] = useState('');
  const [genre, setGenre] = useState(initialGenre || 'All');
  const [format, setFormat] = useState(initialFormat || 'All');
  const [status, setStatus] = useState('All');
  const [audio, setAudio] = useState('All');
  const [sort, setSort] = useState('popular');
  const [includeJikan, setIncludeJikan] = useState(false);
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<AnimeItem[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialGenre) setGenre(initialGenre);
  }, [initialGenre]);

  useEffect(() => {
    if (initialFormat) setFormat(initialFormat);
  }, [initialFormat]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.getAnimeList({
          q: searchText.trim(),
          genre,
          format,
          status,
          audio,
          sort,
          includeJikan,
          page,
          limit: 12,
        });
        if (!active) return;

        // Merge admin-published Firestore anime titles on page 1 if matching filters
        const extraAdmin =
          page === 1
            ? adminAnime.filter((a) => {
                if (searchText.trim() && !a.title.toLowerCase().includes(searchText.trim().toLowerCase())) {
                  return false;
                }
                if (genre !== 'All' && !a.genres.includes(genre)) return false;
                if (format !== 'All' && a.format !== format) return false;
                if (status !== 'All' && a.status !== status) return false;
                if (audio !== 'All' && !a.audioLanguages.includes(audio as 'Japanese' | 'English' | 'Hindi')) {
                  return false;
                }
                return !res.items.some((existing) => existing.id === a.id);
              })
            : [];

        setItems([...extraAdmin, ...res.items]);
        setTotalPages(res.totalPages);
        setTotalCount(res.total + extraAdmin.length);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load anime catalog.');
      } finally {
        if (active) setLoading(false);
      }
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchText, genre, format, status, audio, sort, includeJikan, page, adminAnime]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-6">
        <div>
          <p className="text-xs font-medium text-violet-600 dark:text-violet-400">
            Licensed Anime Catalog
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-1">
            Discover Anime & Movies
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">
            Filter legally licensed simulcasts and theatrical films by genre, audio language, format, and release status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
          <button
            type="button"
            onClick={() => onNavigate({ view: 'seasonal' })}
            className="h-10 px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            Seasonal Charts
          </button>
          <button
            type="button"
            onClick={() => {
              setIncludeJikan((v) => !v);
              setPage(1);
            }}
            className={`h-10 px-4 rounded-xl border text-xs font-semibold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 ${
              includeJikan
                ? 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                : 'border-slate-200 dark:border-white/10 bg-white dark:bg-[#121322] text-slate-700 dark:text-slate-300 hover:border-violet-500'
            }`}
          >
            <Globe className="w-4 h-4" />
            {includeJikan ? 'Jikan / MAL Live Metadata Active' : 'Sync Jikan / MAL Metadata'}
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => {
                setSearchText(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by title, studio, or keyword..."
              className="w-full h-10 pl-10 pr-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0C14] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-violet-500"
            />
          </div>

          <select
            aria-label="Filter by format"
            value={format}
            onChange={(e) => {
              setFormat(e.target.value);
              setPage(1);
            }}
            className="h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0C14] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-violet-500"
          >
            <option value="All">All Formats</option>
            <option value="TV">TV Series</option>
            <option value="Movie">Movies</option>
          </select>

          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0C14] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-violet-500"
          >
            <option value="All">All Statuses</option>
            <option value="Ongoing">Ongoing</option>
            <option value="Completed">Completed</option>
          </select>

          <select
            aria-label="Filter by audio language"
            value={audio}
            onChange={(e) => {
              setAudio(e.target.value);
              setPage(1);
            }}
            className="h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0C14] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-violet-500"
          >
            <option value="All">All Audio</option>
            <option value="Hindi">Hindi Dub</option>
            <option value="English">English Dub</option>
            <option value="Japanese">Japanese Audio</option>
          </select>

          <select
            aria-label="Sort catalog"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0C14] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-violet-500"
          >
            <option value="popular">Most Popular</option>
            <option value="newest">Newest Releases</option>
            <option value="rating">Highest Rated</option>
            <option value="alphabetical">Alphabetical (A–Z)</option>
          </select>
        </div>

        {/* Interactive Genre Filter Row */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          {GENRE_OPTIONS.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => {
                setGenre(g);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                genre === g
                  ? 'bg-violet-600 text-white'
                  : 'bg-slate-100 dark:bg-white/6 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/12'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
        <span>Showing {items.length} of {totalCount} titles</span>
        {(genre !== 'All' || format !== 'All' || status !== 'All' || audio !== 'All' || searchText) && (
          <button
            type="button"
            onClick={() => {
              setSearchText('');
              setGenre('All');
              setFormat('All');
              setStatus('All');
              setAudio('All');
              setPage(1);
            }}
            className="text-violet-600 dark:text-violet-400 font-medium hover:underline"
          >
            Reset all filters
          </button>
        )}
      </div>

      {error ? (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-600 dark:text-rose-300">
          {error}
        </div>
      ) : loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="space-y-3 animate-pulse">
              <div className="aspect-[3/4] rounded-2xl bg-slate-200 dark:bg-white/8" />
              <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-white/8" />
              <div className="h-3 w-1/2 rounded bg-slate-200 dark:bg-white/8" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] p-12 text-center">
          <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
            No anime titles matched those filters
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Broaden your genre or language selection, or sync live Jikan / MAL metadata.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
          {items.map((item) => (
            <article
              key={item.id}
              className="group cursor-pointer flex flex-col"
              onClick={() => onNavigate({ view: 'anime-detail', id: item.id })}
            >
              <div className="relative aspect-[3/4] rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-[#121322]">
                <ResilientImage
                  src={item.coverImage}
                  alt={item.title}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-white tabular-nums">
                  <span className="font-semibold flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                    {item.rating.toFixed(1)}
                  </span>
                  <span className="font-mono text-[11px] text-slate-200">
                    {item.format === 'Movie' ? 'Movie' : `${item.totalEpisodes} EP`}
                  </span>
                </div>
              </div>

              <div className="pt-3 space-y-1">
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors line-clamp-1">
                  {item.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {item.releaseYear} · {item.status} · {item.audioLanguages.join(' / ')}
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500 line-clamp-1">
                  {item.genres.slice(0, 3).join(' · ')}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-4">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-sm font-medium disabled:opacity-40 hover:border-violet-500"
          >
            Previous
          </button>
          <span className="text-sm font-mono tabular-nums text-slate-600 dark:text-slate-400">
            Page {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-sm font-medium disabled:opacity-40 hover:border-violet-500"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
