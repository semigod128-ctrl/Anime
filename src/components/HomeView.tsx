import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  Play,
  Star,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, type HomePayload } from '../services/api.ts';
import { formatCountdown, formatReleaseTime } from './DailyScheduleView.tsx';
import { HeroCarousel } from './HeroCarousel.tsx';
import type { AppRoute } from './Navbar.tsx';
import { ResilientImage } from './ResilientImage.tsx';

interface HomeViewProps {
  onNavigate: (route: AppRoute) => void;
}

export function HomeView({ onNavigate }: HomeViewProps) {
  const [data, setData] = useState<HomePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let active = true;
    api
      .getHome()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load homepage.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-10 animate-pulse">
        <div className="h-[480px] rounded-2xl bg-slate-200 dark:bg-white/8" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] rounded-2xl bg-slate-200 dark:bg-white/8" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-8 text-center text-sm text-rose-600 dark:text-rose-300">
        {error || 'Unable to load ANIMEVERSE feed.'}
      </div>
    );
  }

  return (
    <div className="space-y-14">
      {/* 1. Cinematic Featured Hero Carousel */}
      <HeroCarousel items={data.featured} onNavigate={onNavigate} />

      {/* 2. Daily Updated Feed with Live Timings & Countdown Timers */}
      <section aria-labelledby="daily-feed-heading" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-sky-600 dark:text-sky-400 flex items-center gap-1.5">
              <CalendarClock className="w-3.5 h-3.5" />
              Live Simulcast & Simulpub Timings
            </p>
            <h2
              id="daily-feed-heading"
              className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-0.5"
            >
              Daily Release Feed
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ view: 'schedule' })}
            className="text-sm font-semibold text-violet-600 dark:text-violet-400 hover:underline flex items-center gap-1.5 whitespace-nowrap"
          >
            Full Weekly Schedule
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {data.upNext.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() =>
                item.mediaType === 'anime'
                  ? onNavigate({ view: 'anime-detail', id: item.mediaId })
                  : onNavigate({ view: 'manga-detail', id: item.mediaId })
              }
              className="group rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] hover:border-violet-500/60 p-4 text-left transition-colors flex flex-col justify-between gap-3"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-20 rounded-xl overflow-hidden shrink-0 border border-slate-200 dark:border-white/10">
                  <ResilientImage
                    src={item.coverImage}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="text-[11px] font-mono font-semibold text-violet-600 dark:text-violet-400 uppercase tabular-nums">
                    {item.dayOfWeek.slice(0, 3)} · {item.releaseNumberLabel}
                  </div>
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white group-hover:text-violet-600 dark:group-hover:text-violet-400 line-clamp-2 leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {item.provider}
                  </p>
                </div>
              </div>

              <div className="pt-2.5 border-t border-slate-200 dark:border-white/8 flex items-center justify-between text-xs font-mono tabular-nums">
                <span className="text-slate-600 dark:text-slate-300">
                  {formatReleaseTime(item, 'local')}
                </span>
                <span className="font-semibold text-sky-600 dark:text-sky-400">
                  {formatCountdown(item.nextReleaseIso, nowMs)}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 3. Trending Anime */}
      <section aria-labelledby="trending-anime-heading" className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2
              id="trending-anime-heading"
              className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white"
            >
              Trending Anime
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Licensed simulcasts with Japanese, English, and Hindi audio availability.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate({ view: 'seasonal' })}
              className="text-sm font-semibold text-sky-600 dark:text-sky-400 hover:underline whitespace-nowrap"
            >
              Seasonal Charts
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'anime' })}
              className="text-sm font-semibold text-violet-600 dark:text-violet-400 hover:underline flex items-center gap-1.5 whitespace-nowrap"
            >
              View Catalog
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-5">
          {data.trending.map((anime) => (
            <article
              key={anime.id}
              onClick={() => onNavigate({ view: 'anime-detail', id: anime.id })}
              className="group cursor-pointer flex flex-col"
            >
              <div className="relative aspect-[3/4] rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-[#121322]">
                <ResilientImage
                  src={anime.coverImage}
                  alt={anime.title}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                />
                <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
                <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-xs text-white tabular-nums">
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                    {anime.rating.toFixed(1)}
                  </span>
                  <span className="font-mono text-[11px]">
                    {anime.format === 'Movie' ? 'Movie' : `${anime.totalEpisodes} EP`}
                  </span>
                </div>
              </div>
              <div className="pt-2.5 space-y-1">
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white group-hover:text-violet-600 dark:group-hover:text-violet-400 line-clamp-1">
                  {anime.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {anime.releaseYear} · {anime.audioLanguages.join(' / ')}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 4. Recently Updated Episodes */}
      <section aria-labelledby="recent-episodes-heading" className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2
              id="recent-episodes-heading"
              className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white"
            >
              Recently Updated Episodes
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Jump directly into the latest episodes with English and Hindi subtitles.
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {data.recentlyUpdated.map((anime) => {
            const latestEp = anime.episodes[anime.episodes.length - 1];
            if (!latestEp) return null;
            return (
              <button
                key={anime.id}
                type="button"
                onClick={() =>
                  onNavigate({
                    view: 'watch',
                    animeId: anime.id,
                    episode: latestEp.episodeNumber,
                  })
                }
                className="group rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] hover:border-violet-500/60 overflow-hidden text-left transition-colors"
              >
                <div className="relative aspect-video overflow-hidden bg-slate-900">
                  <ResilientImage
                    src={latestEp.thumbnail}
                    alt={`${anime.title} Episode ${latestEp.episodeNumber}`}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="w-11 h-11 rounded-full bg-violet-600/90 text-white flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    </span>
                  </div>
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-white font-mono tabular-nums">
                    <span>EP {String(latestEp.episodeNumber).padStart(2, '0')}</span>
                    <span>{anime.audioLanguages.join(' · ')}</span>
                  </div>
                </div>
                <div className="p-4 space-y-1">
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {anime.title}
                  </p>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white group-hover:text-violet-600 dark:group-hover:text-violet-400 truncate">
                    {latestEp.title}
                  </h3>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 5. Popular Manga (MANGA Plus Inspired) */}
      <section aria-labelledby="popular-manga-heading" className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2
              id="popular-manga-heading"
              className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white"
            >
              Popular Manga
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Authorized simulpub chapters readable in English and Hindi.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ view: 'manga' })}
            className="text-sm font-semibold text-violet-600 dark:text-violet-400 hover:underline flex items-center gap-1.5 whitespace-nowrap"
          >
            Explore Manga Hub
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
          {data.popularManga.map((manga) => (
            <article key={manga.id} className="group flex flex-col">
              <button
                type="button"
                onClick={() => onNavigate({ view: 'manga-detail', id: manga.id })}
                className="relative aspect-[3/4] rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10"
              >
                <ResilientImage
                  src={manga.coverImage}
                  alt={manga.title}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
                <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/85 to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-white font-mono tabular-nums">
                  <span>CH {manga.latestChapter}</span>
                  <span>{manga.languages.join('/')}</span>
                </div>
              </button>

              <div className="pt-3 flex-1 flex flex-col justify-between gap-2.5">
                <div>
                  <button
                    type="button"
                    onClick={() => onNavigate({ view: 'manga-detail', id: manga.id })}
                    className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white group-hover:text-violet-600 dark:group-hover:text-violet-400 text-left line-clamp-1"
                  >
                    {manga.title}
                  </button>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {manga.author} · {new Date(manga.updatedAt).toLocaleDateString()}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onNavigate({
                      view: 'manga-reader',
                      mangaId: manga.id,
                      chapter: manga.latestChapter,
                    })
                  }
                  className="h-9 w-full rounded-xl border border-slate-200 dark:border-white/12 hover:border-violet-500 hover:bg-violet-600 hover:text-white text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors flex items-center justify-center gap-1.5"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Read Now
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 6. Popular Genres Directory */}
      <section aria-labelledby="genres-heading" className="space-y-5">
        <h2
          id="genres-heading"
          className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white"
        >
          Browse by Genre
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3.5">
          {data.genres.map((g) => (
            <button
              key={g.slug}
              type="button"
              onClick={() => onNavigate({ view: 'anime', genre: g.name })}
              className="group rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] hover:border-violet-500/60 p-4 text-left transition-colors"
            >
              <p className="font-display text-base font-bold text-slate-900 dark:text-white group-hover:text-violet-600 dark:group-hover:text-violet-400">
                {g.name}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                {g.animeCount} Anime · {g.mangaCount} Manga
              </p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
