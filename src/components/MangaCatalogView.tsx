import { BookOpen, Search, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../services/api.ts';
import type { MangaItem } from '../types/media.ts';
import type { AppRoute } from './Navbar.tsx';
import { ResilientImage } from './ResilientImage.tsx';

interface MangaCatalogViewProps {
  initialGenre?: string;
  onNavigate: (route: AppRoute) => void;
}

const MANGA_GENRES = [
  'All',
  'Action',
  'Adventure',
  'Fantasy',
  'Mystery',
  'Romance',
  'Thriller',
  'Isekai',
  'Sports',
  'Slice of Life',
];

export function MangaCatalogView({ initialGenre, onNavigate }: MangaCatalogViewProps) {
  const { adminManga } = useAuth();
  const [searchText, setSearchText] = useState('');
  const [genre, setGenre] = useState(initialGenre || 'All');
  const [language, setLanguage] = useState('All');
  const [status, setStatus] = useState('All');
  const [sort, setSort] = useState('popular');
  const [items, setItems] = useState<MangaItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (initialGenre) setGenre(initialGenre);
  }, [initialGenre]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.getMangaList({
          q: searchText.trim(),
          genre,
          lang: language,
          status,
          sort,
        });
        if (!active) return;

        const extraAdmin = adminManga.filter((m) => {
          if (searchText.trim() && !m.title.toLowerCase().includes(searchText.trim().toLowerCase())) {
            return false;
          }
          if (genre !== 'All' && !m.genres.includes(genre)) return false;
          if (status !== 'All' && m.status !== status) return false;
          if (language !== 'All' && !m.languages.includes(language as 'English' | 'Hindi')) {
            return false;
          }
          return !res.items.some((existing) => existing.id === m.id);
        });

        setItems([...extraAdmin, ...res.items]);
      } finally {
        if (active) setLoading(false);
      }
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchText, genre, language, status, sort, adminManga]);

  const featured = items[0];

  return (
    <div className="space-y-9">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-white/10 pb-6">
        <p className="text-xs font-medium text-pink-600 dark:text-pink-400">
          MANGA Plus-Inspired Reading Hub
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-1">
          Licensed Manga & Simulpubs
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 max-w-2xl">
          Read authorized chapters in English and Hindi with vertical scroll or horizontal page-turn reading modes, bookmarks, and synced reading progress.
        </p>
      </div>

      {/* Featured Manga Editorial Spotlight */}
      {featured && !searchText && genre === 'All' && (
        <section className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] overflow-hidden grid md:grid-cols-12 items-stretch">
          <div className="md:col-span-4 lg:col-span-3 relative min-h-[280px]">
            <ResilientImage
              src={featured.coverImage}
              alt={featured.title}
              priority
              className="w-full h-full object-cover"
            />
          </div>
          <div className="md:col-span-8 lg:col-span-9 p-6 sm:p-8 flex flex-col justify-center space-y-4">
            <div className="text-xs font-medium text-violet-600 dark:text-violet-400">
              Featured Simulpub · {featured.publisher}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              {featured.title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              {featured.description}
            </p>
            <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              By {featured.author} · Latest: Chapter {featured.latestChapter} · Available in{' '}
              {featured.languages.join(' & ')}
            </div>
            <div className="pt-1 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  onNavigate({
                    view: 'manga-reader',
                    mangaId: featured.id,
                    chapter: featured.latestChapter,
                  })
                }
                className="h-10 px-5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold transition-colors flex items-center gap-2 whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4" />
                Read Latest Chapter ({featured.latestChapter})
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ view: 'manga-detail', id: featured.id })}
                className="h-10 px-4 rounded-xl border border-slate-200 dark:border-white/12 text-sm font-semibold text-slate-800 dark:text-slate-200 hover:border-violet-500 whitespace-nowrap"
              >
                All Chapters
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Search & Filter Controls */}
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search manga title or author..."
              className="w-full h-10 pl-10 pr-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0C14] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-violet-500"
            />
          </div>

          <select
            aria-label="Filter manga by language"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0C14] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-violet-500"
          >
            <option value="All">All Languages</option>
            <option value="English">English</option>
            <option value="Hindi">Hindi (हिन्दी)</option>
          </select>

          <select
            aria-label="Filter manga by status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0C14] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-violet-500"
          >
            <option value="All">All Statuses</option>
            <option value="Ongoing">Ongoing</option>
            <option value="Completed">Completed</option>
          </select>

          <select
            aria-label="Sort manga"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0C14] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-violet-500"
          >
            <option value="popular">Popular Manga</option>
            <option value="updated">Recently Updated</option>
            <option value="alphabetical">Alphabetical (A–Z)</option>
          </select>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {MANGA_GENRES.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGenre(g)}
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

      {/* Manga Grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="space-y-3 animate-pulse">
              <div className="aspect-[3/4] rounded-2xl bg-slate-200 dark:bg-white/8" />
              <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-white/8" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] p-12 text-center">
          <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
            No manga titles matched your filters
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
          {items.map((manga) => (
            <article key={manga.id} className="group flex flex-col">
              <button
                type="button"
                onClick={() => onNavigate({ view: 'manga-detail', id: manga.id })}
                className="relative aspect-[3/4] rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-[#121322] text-left"
              >
                <ResilientImage
                  src={manga.coverImage}
                  alt={manga.title}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/85 to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-white tabular-nums">
                  <span className="font-mono font-semibold">CH {manga.latestChapter}</span>
                  <span className="inline-flex items-center gap-1">
                    <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                    {manga.rating.toFixed(1)}
                  </span>
                </div>
              </button>

              <div className="pt-3 flex-1 flex flex-col justify-between gap-2">
                <div>
                  <button
                    type="button"
                    onClick={() => onNavigate({ view: 'manga-detail', id: manga.id })}
                    className="font-display text-base font-bold text-slate-900 dark:text-white group-hover:text-violet-600 dark:group-hover:text-violet-400 text-left line-clamp-1"
                  >
                    {manga.title}
                  </button>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {manga.author} · {manga.languages.join(' / ')}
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
                  className="w-full h-9 rounded-xl border border-slate-200 dark:border-white/10 hover:border-violet-500 hover:bg-violet-600 hover:text-white text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors"
                >
                  Read Now
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
