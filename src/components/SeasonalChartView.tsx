import {
  Bookmark,
  Check,
  ExternalLink,
  LayoutGrid,
  List,
  Play,
  Star,
  Timer,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../services/api.ts';
import type { SeasonalAnimeItem } from '../types/media.ts';
import { formatCountdown } from './DailyScheduleView.tsx';
import { ResilientImage } from './ResilientImage.tsx';

type SeasonKey = 'WINTER' | 'SPRING' | 'SUMMER' | 'FALL';

const SEASONS: { key: SeasonKey; label: string }[] = [
  { key: 'WINTER', label: 'Winter' },
  { key: 'SPRING', label: 'Spring' },
  { key: 'SUMMER', label: 'Summer' },
  { key: 'FALL', label: 'Fall' },
];

const YEARS = [2026, 2025, 2024];

const GENRES = [
  'All',
  'Action',
  'Adventure',
  'Fantasy',
  'Romance',
  'Comedy',
  'Mystery',
  'Thriller',
  'Sports',
  'Slice of Life',
];

export function SeasonalChartView() {
  const { isInLibrary, toggleLibraryItem } = useAuth();
  const [season, setSeason] = useState<SeasonKey>('FALL');
  const [year, setYear] = useState<number>(2026);
  const [genre, setGenre] = useState('All');
  const [studio, setStudio] = useState('All');
  const [hindiOnly, setHindiOnly] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'compact'>('grid');

  const [items, setItems] = useState<SeasonalAnimeItem[]>([]);
  const [studios, setStudios] = useState<string[]>([]);
  const [liveSource, setLiveSource] = useState<'anilist' | 'curated-fallback'>('anilist');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [trailerItem, setTrailerItem] = useState<SeasonalAnimeItem | null>(null);

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.getSeasonalAnime({ season, year, genre, studio, hindiOnly });
        if (!active) return;
        setItems(res.items);
        setStudios(res.studios);
        setLiveSource(res.liveSource);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load seasonal anime chart.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [season, year, genre, studio, hindiOnly]);

  const handleToggleWatchlist = async (item: SeasonalAnimeItem) => {
    await toggleLibraryItem({
      itemId: item.id,
      mediaType: 'anime',
      listType: 'watchlist',
      title: item.title,
      coverImage: item.coverImage,
    });
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-6">
        <div>
          <p className="text-xs font-medium text-sky-600 dark:text-sky-400">
            {liveSource === 'anilist'
              ? 'Live AniList GraphQL Seasonal Chart'
              : 'Curated Seasonal & Legal Streaming Chart'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-1">
            {season.charAt(0) + season.slice(1).toLowerCase()} {year} Anime Chart
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 max-w-2xl">
            Browse seasonal anime with live airing countdowns, studio filters, Hindi-dubbed availability on Crunchyroll & Muse India, official trailers, and instant watchlist status.
          </p>
        </div>

        {/* Season & Year Selector */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-white/6">
            {SEASONS.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => {
                  setSeason(s.key);
                  setStudio('All');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  season === s.key
                    ? 'bg-white dark:bg-violet-600 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <select
            aria-label="Select release year"
            value={year}
            onChange={(e) => {
              setYear(Number(e.target.value));
              setStudio('All');
            }}
            className="h-9 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] text-xs font-mono font-semibold text-slate-900 dark:text-white"
          >
            {YEARS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Filters + Grid/Compact View Switcher */}
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter by genre"
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
            className="h-9 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0C14] text-xs font-medium text-slate-900 dark:text-white"
          >
            {GENRES.map((g) => (
              <option key={g} value={g}>
                Genre: {g}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by studio"
            value={studio}
            onChange={(e) => setStudio(e.target.value)}
            className="h-9 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0C14] text-xs font-medium text-slate-900 dark:text-white max-w-[200px]"
          >
            <option value="All">Studio: All</option>
            {studios.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setHindiOnly((v) => !v)}
            className={`h-9 px-3.5 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap ${
              hindiOnly
                ? 'border-violet-500 bg-violet-600 text-white'
                : 'border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-violet-500'
            }`}
          >
            Hindi Dub Available
          </button>
        </div>

        {/* Grid vs Compact List Toggle */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/6">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            aria-label="Poster grid view"
            className={`h-8 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
              viewMode === 'grid'
                ? 'bg-white dark:bg-violet-600 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Grid
          </button>
          <button
            type="button"
            onClick={() => setViewMode('compact')}
            aria-label="Compact list view"
            className={`h-8 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
              viewMode === 'compact'
                ? 'bg-white dark:bg-violet-600 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            List
          </button>
        </div>
      </div>

      {/* Results */}
      {error ? (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-600 dark:text-rose-300">
          {error}
        </div>
      ) : loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-56 rounded-2xl bg-slate-200 dark:bg-white/8 animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] p-12 text-center">
          <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
            No seasonal anime matched these filters
          </p>
          <button
            type="button"
            onClick={() => {
              setGenre('All');
              setStudio('All');
              setHindiOnly(false);
            }}
            className="mt-4 h-9 px-4 rounded-xl bg-violet-600 text-white text-xs font-semibold"
          >
            Reset Filters
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {items.map((item) => {
            const inList = isInLibrary(item.id, 'watchlist');
            return (
              <article
                key={item.id}
                className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] overflow-hidden flex flex-col sm:flex-row hover:border-violet-500/50 transition-colors"
              >
                <div className="relative sm:w-40 shrink-0 aspect-[3/4] sm:aspect-auto bg-slate-900">
                  <ResilientImage
                    src={item.coverImage}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/90 to-transparent" />
                  <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-xs text-white tabular-nums">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                      {item.score.toFixed(1)}
                    </span>
                    <span className="font-mono text-[11px]">
                      {item.episodes ? `${item.episodes} EP` : item.format}
                    </span>
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3 min-w-0">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="truncate font-medium text-violet-600 dark:text-violet-400">
                        {item.studio}
                      </span>
                      {inList && (
                        <span className="text-sky-600 dark:text-sky-400 font-semibold shrink-0">
                          In Watchlist
                        </span>
                      )}
                    </div>

                    <h2 className="font-display text-base font-bold text-slate-900 dark:text-white line-clamp-2 leading-snug">
                      {item.title}
                    </h2>

                    {item.nextAiringEpisode && (
                      <div className="flex items-center gap-1.5 text-xs font-mono text-sky-600 dark:text-sky-400 tabular-nums">
                        <Timer className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          EP {item.nextAiringEpisode.episode} in{' '}
                          {formatCountdown(item.nextAiringEpisode.airingAtIso, nowMs)}
                        </span>
                      </div>
                    )}

                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-3 leading-relaxed">
                      {item.synopsis}
                    </p>

                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {item.genres.slice(0, 3).join(' · ')}
                      {item.hasHindiDub ? ' · Hindi Dub Available' : ''}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-200 dark:border-white/8 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleWatchlist(item)}
                      className={`h-8 px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                        inList
                          ? 'border-sky-500/60 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                          : 'border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-200 hover:border-violet-500'
                      }`}
                    >
                      {inList ? <Check className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                      {inList ? 'Saved' : 'Watchlist'}
                    </button>

                    {item.trailerYoutubeId && (
                      <button
                        type="button"
                        onClick={() => setTrailerItem(item)}
                        className="h-8 px-3 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold flex items-center gap-1 whitespace-nowrap"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        Trailer
                      </button>
                    )}

                    {item.streamingLinks[0] && (
                      <a
                        href={item.streamingLinks[0].url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-8 px-2.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-violet-500 inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        {item.streamingLinks[0].site}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* Compact Data-Grid List View */
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/10 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 font-semibold">Anime Title</th>
                <th className="py-3 px-4 font-semibold">Studio</th>
                <th className="py-3 px-4 font-semibold">Next Airing</th>
                <th className="py-3 px-4 font-semibold text-right">Score</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-white/8 text-sm">
              {items.map((item) => {
                const inList = isInLibrary(item.id, 'watchlist');
                return (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <ResilientImage
                          src={item.coverImage}
                          alt={item.title}
                          className="w-9 h-12 rounded-md object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-display font-bold text-slate-900 dark:text-white truncate max-w-[260px]">
                            {item.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {item.genres.slice(0, 2).join(' · ')}
                            {item.hasHindiDub ? ' · Hindi Dub' : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                      {item.studio}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono tabular-nums text-sky-600 dark:text-sky-400">
                      {item.nextAiringEpisode
                        ? `EP ${item.nextAiringEpisode.episode} · ${formatCountdown(item.nextAiringEpisode.airingAtIso, nowMs)}`
                        : item.status}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                      {item.score.toFixed(1)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        {item.trailerYoutubeId && (
                          <button
                            type="button"
                            onClick={() => setTrailerItem(item)}
                            className="h-8 px-2.5 rounded-lg bg-violet-600 text-white text-xs font-semibold"
                          >
                            Trailer
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleToggleWatchlist(item)}
                          className={`h-8 px-2.5 rounded-lg border text-xs font-semibold ${
                            inList
                              ? 'border-sky-500 text-sky-600 dark:text-sky-400'
                              : 'border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {inList ? 'Saved' : '+ List'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Official YouTube Trailer Lightbox Modal */}
      {trailerItem && trailerItem.trailerYoutubeId && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setTrailerItem(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Official trailer for ${trailerItem.title}`}
        >
          <div
            className="w-full max-w-4xl rounded-2xl border border-white/15 bg-[#0C0D16] overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs text-sky-400 font-medium">Official Licensed Trailer</p>
                <h3 className="font-display text-base font-bold text-white truncate">
                  {trailerItem.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setTrailerItem(null)}
                aria-label="Close trailer"
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="aspect-video bg-black">
              <iframe
                title={`${trailerItem.title} Official Trailer`}
                src={`https://www.youtube-nocookie.com/embed/${trailerItem.trailerYoutubeId}?autoplay=1&rel=0`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
