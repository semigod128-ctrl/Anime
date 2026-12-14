import { Bookmark, Check, ChevronLeft, ChevronRight, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import type { AnimeItem } from '../types/media.ts';
import type { AppRoute } from './Navbar.tsx';
import { ResilientImage } from './ResilientImage.tsx';

interface HeroCarouselProps {
  items: AnimeItem[];
  onNavigate: (route: AppRoute) => void;
}

export function HeroCarousel({ items, onNavigate }: HeroCarouselProps) {
  const [index, setIndex] = useState(0);
  const { isInLibrary, toggleLibraryItem } = useAuth();

  useEffect(() => {
    if (items.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % items.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [items.length]);

  if (!items.length) return null;

  const current = items[index % items.length];
  const inWatchlist = isInLibrary(current.id, 'watchlist');

  const handleToggleWatchlist = async () => {
    await toggleLibraryItem({
      itemId: current.id,
      mediaType: 'anime',
      listType: 'watchlist',
      title: current.title,
      coverImage: current.coverImage,
    });
  };

  return (
    <section
      aria-label="Featured anime showcase"
      className="relative w-full overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/10 bg-[#09090F] min-h-[460px] sm:min-h-[540px] flex items-end"
    >
      {/* Background Key Visual */}
      <ResilientImage
        key={current.id}
        src={current.bannerImage}
        alt={current.title}
        priority
        className="absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-500"
      />

      {/* Measured Contrast Scrim (>= 4.5:1 text legibility) */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#09090F] via-[#09090F]/70 to-[#09090F]/20" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#09090F]/95 via-[#09090F]/55 to-transparent" />

      <div className="relative z-10 w-full p-6 sm:p-10 lg:p-12 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
        <div className="max-w-2xl space-y-4">
          {/* Clean unboxed editorial metadata line */}
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-medium text-sky-300 tabular-nums">
            <span>{current.licensedProvider}</span>
            <span aria-hidden="true">·</span>
            <span>{current.releaseYear}</span>
            <span aria-hidden="true">·</span>
            <span>{current.rating.toFixed(1)} / 10</span>
            <span aria-hidden="true">·</span>
            <span>
              {current.format === 'Movie' ? 'Feature Film' : `${current.totalEpisodes} Episodes`}
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.08] text-balance">
            {current.title}
          </h1>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed line-clamp-3 max-w-xl">
            {current.synopsis}
          </p>

          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300/90">
            <span>{current.genres.join(' · ')}</span>
            <span aria-hidden="true">/</span>
            <span>Audio: {current.audioLanguages.join(', ')}</span>
            <span aria-hidden="true">/</span>
            <span>Subtitles: {current.subtitleLanguages.join(', ')}</span>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate({ view: 'watch', animeId: current.id, episode: 1 })}
              className="h-11 px-6 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4 fill-current" />
              Watch Now
            </button>

            <button
              type="button"
              onClick={handleToggleWatchlist}
              className={`h-11 px-5 rounded-xl border text-sm font-semibold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 ${
                inWatchlist
                  ? 'border-sky-400/60 bg-sky-500/20 text-sky-200'
                  : 'border-white/20 bg-white/10 hover:bg-white/18 text-white'
              }`}
            >
              {inWatchlist ? <Check className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
              {inWatchlist ? 'In Watchlist' : 'Add to Watchlist'}
            </button>

            <button
              type="button"
              onClick={() => onNavigate({ view: 'anime-detail', id: current.id })}
              className="h-11 px-4 rounded-xl text-sm font-medium text-slate-200 hover:text-white underline-offset-4 hover:underline whitespace-nowrap shrink-0"
            >
              Series Details
            </button>
          </div>
        </div>

        {/* Carousel Controls */}
        {items.length > 1 && (
          <div className="flex items-center gap-3 self-start lg:self-end">
            <div className="flex items-center gap-2 mr-2">
              {items.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  aria-label={`View featured slide ${idx + 1}: ${slide.title}`}
                  onClick={() => setIndex(idx)}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === index ? 'w-8 bg-violet-400' : 'w-2.5 bg-white/30 hover:bg-white/60'
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              aria-label="Previous featured anime"
              onClick={() => setIndex((prev) => (prev - 1 + items.length) % items.length)}
              className="w-10 h-10 rounded-xl border border-white/15 bg-black/40 hover:bg-black/70 text-white flex items-center justify-center transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Next featured anime"
              onClick={() => setIndex((prev) => (prev + 1) % items.length)}
              className="w-10 h-10 rounded-xl border border-white/15 bg-black/40 hover:bg-black/70 text-white flex items-center justify-center transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
