import { Clock, Film, Globe, Search, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { api, type GlobalSearchResponse } from '../services/api.ts';
import type { AppRoute } from './Navbar.tsx';
import { ResilientImage } from './ResilientImage.tsx';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (route: AppRoute) => void;
}

const HISTORY_KEY = 'animeverse_search_history_v1';

export function SearchModal({ open, onClose, onNavigate }: SearchModalProps) {
  const [queryText, setQueryText] = useState('');
  const [includeJikan, setIncludeJikan] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<GlobalSearchResponse | null>(null);
  const [activeFilter, setActiveFilter] = useState<'all' | 'anime' | 'movies' | 'manga'>('all');
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // Debounced search (250ms)
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.globalSearch(queryText.trim(), includeJikan);
        setResults(res);
      } catch {
        setResults(null);
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [queryText, includeJikan, open]);

  if (!open) return null;

  const recordSearch = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    const next = [clean, ...recentSearches.filter((r) => r.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
    setRecentSearches(next);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const clearHistory = () => {
    setRecentSearches([]);
    try {
      localStorage.removeItem(HISTORY_KEY);
    } catch {
      // ignore
    }
  };

  const jumpTo = (route: AppRoute, searchTerm?: string) => {
    if (searchTerm) recordSearch(searchTerm);
    onNavigate(route);
    onClose();
  };

  const popular = results?.popularSearches || [
    'Astral Blade',
    'Eclipse Chronicles',
    'Hindi Dub',
    'Kurogane',
    'Velvet Labyrinth',
    'Isekai',
  ];

  const showAnime = activeFilter === 'all' || activeFilter === 'anime';
  const showMovies = activeFilter === 'all' || activeFilter === 'movies';
  const showManga = activeFilter === 'all' || activeFilter === 'manga';

  const hasMatches =
    (results?.anime.length || 0) +
      (results?.movies.length || 0) +
      (results?.manga.length || 0) +
      (results?.genres.length || 0) +
      (results?.jikan.length || 0) >
    0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 backdrop-blur-sm p-4 pt-16 sm:pt-24"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Global search"
    >
      <div
        className="w-full max-w-3xl rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-white/10">
          <Search className="w-5 h-5 text-violet-500 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search anime, movies, manga, genres, or audio (e.g. Hindi)..."
            className="flex-1 bg-transparent text-slate-900 dark:text-white placeholder:text-slate-400 text-sm sm:text-base focus:outline-none"
          />
          {queryText && (
            <button
              type="button"
              onClick={() => setQueryText('')}
              className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white px-2 py-1"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Bar & Live MAL API Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-2.5 bg-slate-50 dark:bg-[#0D0E18] border-b border-slate-200 dark:border-white/8">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-white/5">
            {(['all', 'anime', 'movies', 'manga'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveFilter(tab)}
                className={`px-3 py-1 rounded-md text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                  activeFilter === tab
                    ? 'bg-white dark:bg-violet-600 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setIncludeJikan((v) => !v)}
            className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors whitespace-nowrap ${
              includeJikan
                ? 'border-sky-500/50 bg-sky-500/10 text-sky-600 dark:text-sky-300'
                : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{includeJikan ? 'Jikan MAL API: On' : 'Include Live MAL API'}</span>
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-4 sm:p-5 space-y-6">
          {!queryText.trim() ? (
            <div className="space-y-5">
              {recentSearches.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Recent Searches
                    </span>
                    <button
                      type="button"
                      onClick={clearHistory}
                      className="text-xs text-slate-500 hover:text-rose-500 flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      Clear history
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {recentSearches.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setQueryText(item)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-white/6 hover:bg-violet-600/15 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
                      >
                        <Clock className="w-3 h-3 text-slate-400" />
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2.5">
                  Popular Searches
                </p>
                <div className="flex flex-wrap gap-2">
                  {popular.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => setQueryText(term)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 hover:border-violet-500 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : loading ? (
            <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              Searching licensed catalog...
            </div>
          ) : !hasMatches ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                No matches for "{queryText}"
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Try searching by genre, studio, or enable Live MAL API above.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {results?.genres && results.genres.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                    Matching Genres
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {results.genres.map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => jumpTo({ view: 'anime', genre: g }, queryText)}
                        className="px-3 py-1.5 rounded-lg bg-violet-600/12 text-violet-700 dark:text-violet-300 text-xs font-medium hover:bg-violet-600 hover:text-white transition-colors"
                      >
                        Browse {g}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {showAnime && results?.anime && results.anime.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2.5">
                    Anime Series ({results.anime.length})
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {results.anime.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => jumpTo({ view: 'anime-detail', id: item.id }, queryText)}
                        className="flex items-center gap-3 p-2.5 rounded-xl border border-slate-200 dark:border-white/8 hover:border-violet-500/60 bg-slate-50/70 dark:bg-white/[0.03] text-left transition-colors"
                      >
                        <ResilientImage
                          src={item.coverImage}
                          alt={item.title}
                          className="w-12 h-16 rounded-lg object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {item.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                            {item.releaseYear} · {item.rating.toFixed(1)} · {item.audioLanguages.join(' / ')}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {showMovies && results?.movies && results.movies.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2.5">
                    Anime Movies ({results.movies.length})
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {results.movies.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => jumpTo({ view: 'anime-detail', id: item.id }, queryText)}
                        className="flex items-center gap-3 p-2.5 rounded-xl border border-slate-200 dark:border-white/8 hover:border-violet-500/60 bg-slate-50/70 dark:bg-white/[0.03] text-left transition-colors"
                      >
                        <ResilientImage
                          src={item.coverImage}
                          alt={item.title}
                          className="w-12 h-16 rounded-lg object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {item.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                            Movie · {item.releaseYear} · {item.rating.toFixed(1)}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {showManga && results?.manga && results.manga.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2.5">
                    Manga ({results.manga.length})
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {results.manga.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => jumpTo({ view: 'manga-detail', id: item.id }, queryText)}
                        className="flex items-center gap-3 p-2.5 rounded-xl border border-slate-200 dark:border-white/8 hover:border-violet-500/60 bg-slate-50/70 dark:bg-white/[0.03] text-left transition-colors"
                      >
                        <ResilientImage
                          src={item.coverImage}
                          alt={item.title}
                          className="w-12 h-16 rounded-lg object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {item.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {item.author} · Ch. {item.latestChapter} · {item.languages.join(' / ')}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results?.jikan && results.jikan.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-sky-600 dark:text-sky-400 mb-2.5 flex items-center gap-1.5">
                    <Film className="w-3.5 h-3.5" />
                    Live MyAnimeList Metadata Results ({results.jikan.length})
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {results.jikan.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => jumpTo({ view: 'anime' }, queryText)}
                        className="flex items-center gap-3 p-2.5 rounded-xl border border-sky-500/20 hover:border-sky-500/60 bg-sky-500/5 text-left transition-colors"
                      >
                        <ResilientImage
                          src={item.coverImage}
                          alt={item.title}
                          className="w-12 h-16 rounded-lg object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {item.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                            {item.releaseYear} · Score {item.rating.toFixed(1)} · MAL Metadata
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
