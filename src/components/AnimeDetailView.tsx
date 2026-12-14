import {
  ArrowLeft,
  Bookmark,
  Check,
  CheckCircle2,
  Heart,
  Play,
  Star,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../services/api.ts';
import type { AnimeItem } from '../types/media.ts';
import type { AppRoute } from './Navbar.tsx';
import { ResilientImage } from './ResilientImage.tsx';

interface AnimeDetailViewProps {
  animeId: string;
  onNavigate: (route: AppRoute) => void;
}

export function AnimeDetailView({ animeId, onNavigate }: AnimeDetailViewProps) {
  const { adminAnime, isInLibrary, toggleLibraryItem, watchHistory } = useAuth();
  const [anime, setAnime] = useState<AnimeItem | null>(null);
  const [similar, setSimilar] = useState<AnimeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);

      // Check admin-added anime first
      const adminMatch = adminAnime.find((a) => a.id === animeId);
      if (adminMatch) {
        setAnime(adminMatch);
        setSimilar([]);
        setLoading(false);
        return;
      }

      try {
        const res = await api.getAnimeDetail(animeId);
        if (!active) return;
        setAnime(res.anime);
        setSimilar(res.similar);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load anime details.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [animeId, adminAnime]);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-72 rounded-2xl bg-slate-200 dark:bg-white/8" />
        <div className="h-8 w-1/2 rounded bg-slate-200 dark:bg-white/8" />
        <div className="h-24 rounded bg-slate-200 dark:bg-white/8" />
      </div>
    );
  }

  if (error || !anime) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] p-10 text-center">
        <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
          {error || 'Anime title not found'}
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ view: 'anime' })}
          className="mt-4 px-5 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-semibold"
        >
          Return to Catalog
        </button>
      </div>
    );
  }

  const inWatchlist = isInLibrary(anime.id, 'watchlist');
  const inFavorites = isInLibrary(anime.id, 'favorite');
  const isCompleted = isInLibrary(anime.id, 'completed');

  const watchedEpisodes = new Set(
    watchHistory.filter((w) => w.animeId === anime.id).map((w) => w.episodeNumber)
  );

  const toggleList = (listType: 'watchlist' | 'favorite' | 'completed') =>
    toggleLibraryItem({
      itemId: anime.id,
      mediaType: 'anime',
      listType,
      title: anime.title,
      coverImage: anime.coverImage,
    });

  return (
    <div className="space-y-10">
      <button
        type="button"
        onClick={() => onNavigate({ view: 'anime' })}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Anime Catalog
      </button>

      {/* Banner & Key Info */}
      <section className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 bg-[#0D0E18]">
        <div className="relative h-56 sm:h-72 w-full">
          <ResilientImage
            src={anime.bannerImage}
            alt={anime.title}
            priority
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D0E18] via-[#0D0E18]/65 to-transparent" />
        </div>

        <div className="relative -mt-28 px-6 pb-8 sm:px-8 flex flex-col md:flex-row gap-6 sm:gap-8">
          <div className="w-36 sm:w-48 shrink-0">
            <div className="aspect-[3/4] rounded-2xl overflow-hidden border border-white/15 shadow-2xl bg-[#121322]">
              <ResilientImage
                src={anime.coverImage}
                alt={anime.title}
                priority
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="flex-1 pt-2 md:pt-10 space-y-4">
            <div>
              <p className="text-xs font-medium text-sky-300">
                {anime.licensedProvider} · {anime.studio}
              </p>
              <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white tracking-tight mt-1 text-balance">
                {anime.title}
              </h1>
              <p className="text-sm text-slate-400 mt-0.5">{anime.altTitle}</p>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-slate-300 tabular-nums">
              <span className="inline-flex items-center gap-1 font-semibold text-amber-400">
                <Star className="w-4 h-4 fill-amber-400" />
                {anime.rating.toFixed(1)}
              </span>
              <span aria-hidden="true">·</span>
              <span>{anime.releaseYear}</span>
              <span aria-hidden="true">·</span>
              <span>{anime.status}</span>
              <span aria-hidden="true">·</span>
              <span>
                {anime.format === 'Movie' ? 'Feature Movie' : `${anime.totalEpisodes} Episodes`}
              </span>
              <span aria-hidden="true">·</span>
              <span>{anime.genres.join(', ')}</span>
            </div>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-3xl">
              {anime.synopsis}
            </p>

            <div className="grid sm:grid-cols-2 gap-3 pt-1 max-w-2xl text-xs">
              <div className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">
                <p className="text-slate-400">Available Audio Languages</p>
                <p className="text-white font-semibold mt-0.5">{anime.audioLanguages.join(' · ')}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">
                <p className="text-slate-400">Available Subtitle Languages</p>
                <p className="text-white font-semibold mt-0.5">
                  {anime.subtitleLanguages.join(' · ')}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate({ view: 'watch', animeId: anime.id, episode: 1 })}
                className="h-11 px-6 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold transition-colors flex items-center gap-2 whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current" />
                Watch Episode 1
              </button>

              <button
                type="button"
                onClick={() => toggleList('watchlist')}
                className={`h-11 px-4 rounded-xl border text-sm font-semibold transition-colors flex items-center gap-2 whitespace-nowrap ${
                  inWatchlist
                    ? 'border-sky-400/60 bg-sky-500/20 text-sky-200'
                    : 'border-white/15 bg-white/8 hover:bg-white/15 text-white'
                }`}
              >
                {inWatchlist ? <Check className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                {inWatchlist ? 'Watchlisted' : 'Watchlist'}
              </button>

              <button
                type="button"
                onClick={() => toggleList('favorite')}
                className={`h-11 px-4 rounded-xl border text-sm font-semibold transition-colors flex items-center gap-2 whitespace-nowrap ${
                  inFavorites
                    ? 'border-pink-400/60 bg-pink-500/20 text-pink-200'
                    : 'border-white/15 bg-white/8 hover:bg-white/15 text-white'
                }`}
              >
                <Heart className={`w-4 h-4 ${inFavorites ? 'fill-current' : ''}`} />
                {inFavorites ? 'Favorited' : 'Favorite'}
              </button>

              <button
                type="button"
                onClick={() => toggleList('completed')}
                className={`h-11 px-4 rounded-xl border text-sm font-semibold transition-colors flex items-center gap-2 whitespace-nowrap ${
                  isCompleted
                    ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                    : 'border-white/15 bg-white/8 hover:bg-white/15 text-white'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                {isCompleted ? 'Completed' : 'Mark Completed'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Episodes List */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Episodes ({anime.episodes.length})
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Select any episode to launch the licensed HLS player
          </span>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {anime.episodes.map((ep) => {
            const watched = watchedEpisodes.has(ep.episodeNumber);
            const mins = Math.round(ep.durationSeconds / 60);
            return (
              <button
                key={ep.id}
                type="button"
                onClick={() =>
                  onNavigate({ view: 'watch', animeId: anime.id, episode: ep.episodeNumber })
                }
                className="group flex items-center gap-4 p-3.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] hover:border-violet-500/60 text-left transition-colors"
              >
                <div className="relative w-32 sm:w-36 aspect-video rounded-xl overflow-hidden bg-slate-900 shrink-0">
                  <ResilientImage
                    src={ep.thumbnail}
                    alt={ep.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-black/35 flex items-center justify-center opacity-90 group-hover:opacity-100">
                    <span className="w-9 h-9 rounded-full bg-violet-600/90 text-white flex items-center justify-center">
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    </span>
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span className="font-mono font-semibold text-violet-600 dark:text-violet-400">
                      EP {String(ep.episodeNumber).padStart(2, '0')}
                    </span>
                    <span>
                      {mins} min {watched ? '· Watched' : ''}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors truncate mt-1">
                    {ep.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1">
                    {ep.synopsis}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Similar Anime */}
      {similar.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Similar Anime
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
            {similar.map((item) => (
              <article
                key={item.id}
                onClick={() => onNavigate({ view: 'anime-detail', id: item.id })}
                className="group cursor-pointer space-y-2.5"
              >
                <div className="aspect-[3/4] rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10">
                  <ResilientImage
                    src={item.coverImage}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white group-hover:text-violet-500 truncate">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {item.releaseYear} · {item.rating.toFixed(1)} · {item.audioLanguages.join('/')}
                </p>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
