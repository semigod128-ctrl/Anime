import { ArrowLeft, Bookmark, BookOpen, Check, Heart } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../services/api.ts';
import type { MangaItem } from '../types/media.ts';
import type { AppRoute } from './Navbar.tsx';
import { ResilientImage } from './ResilientImage.tsx';

interface MangaDetailViewProps {
  mangaId: string;
  onNavigate: (route: AppRoute) => void;
}

export function MangaDetailView({ mangaId, onNavigate }: MangaDetailViewProps) {
  const { adminManga, isInLibrary, toggleLibraryItem, readingProgress } = useAuth();
  const [manga, setManga] = useState<MangaItem | null>(null);
  const [similar, setSimilar] = useState<MangaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      const adminMatch = adminManga.find((m) => m.id === mangaId);
      if (adminMatch) {
        setManga(adminMatch);
        setSimilar([]);
        setLoading(false);
        return;
      }
      try {
        const res = await api.getMangaDetail(mangaId);
        if (!active) return;
        setManga(res.manga);
        setSimilar(res.similar);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load manga details.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [mangaId, adminManga]);

  if (loading) {
    return <div className="h-80 rounded-2xl bg-slate-200 dark:bg-white/8 animate-pulse" />;
  }

  if (error || !manga) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] p-10 text-center">
        <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
          {error || 'Manga not found'}
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ view: 'manga' })}
          className="mt-4 px-5 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-semibold"
        >
          Back to Manga
        </button>
      </div>
    );
  }

  const saved = isInLibrary(manga.id, 'saved_manga');
  const favorited = isInLibrary(manga.id, 'favorite');
  const readChapters = new Map(
    readingProgress.filter((r) => r.mangaId === manga.id).map((r) => [r.chapterNumber, r])
  );

  return (
    <div className="space-y-10">
      <button
        type="button"
        onClick={() => onNavigate({ view: 'manga' })}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Manga Catalog
      </button>

      <section className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] p-6 sm:p-8 flex flex-col md:flex-row gap-8">
        <div className="w-44 sm:w-56 shrink-0">
          <div className="aspect-[3/4] rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10">
            <ResilientImage
              src={manga.coverImage}
              alt={manga.title}
              priority
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="flex-1 space-y-4">
          <div>
            <p className="text-xs font-medium text-pink-600 dark:text-pink-400">
              {manga.publisher} · {manga.status}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white mt-1">
              {manga.title}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{manga.altTitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            <span>Author: {manga.author}</span>
            <span aria-hidden="true">·</span>
            <span>Artist: {manga.artist}</span>
            <span aria-hidden="true">·</span>
            <span>Languages: {manga.languages.join(' & ')}</span>
          </div>

          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
            {manga.description}
          </p>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Genres: {manga.genres.join(' · ')}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() =>
                onNavigate({ view: 'manga-reader', mangaId: manga.id, chapter: 1 })
              }
              className="h-11 px-6 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold transition-colors flex items-center gap-2 whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4" />
              Read Chapter 1
            </button>

            <button
              type="button"
              onClick={() =>
                toggleLibraryItem({
                  itemId: manga.id,
                  mediaType: 'manga',
                  listType: 'saved_manga',
                  title: manga.title,
                  coverImage: manga.coverImage,
                })
              }
              className={`h-11 px-4 rounded-xl border text-sm font-semibold transition-colors flex items-center gap-2 whitespace-nowrap ${
                saved
                  ? 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                  : 'border-slate-200 dark:border-white/15 text-slate-800 dark:text-white hover:border-violet-500'
              }`}
            >
              {saved ? <Check className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
              {saved ? 'Saved Manga' : 'Save Manga'}
            </button>

            <button
              type="button"
              onClick={() =>
                toggleLibraryItem({
                  itemId: manga.id,
                  mediaType: 'manga',
                  listType: 'favorite',
                  title: manga.title,
                  coverImage: manga.coverImage,
                })
              }
              className={`h-11 px-4 rounded-xl border text-sm font-semibold transition-colors flex items-center gap-2 whitespace-nowrap ${
                favorited
                  ? 'border-pink-500 bg-pink-500/15 text-pink-600 dark:text-pink-300'
                  : 'border-slate-200 dark:border-white/15 text-slate-800 dark:text-white hover:border-pink-500'
              }`}
            >
              <Heart className={`w-4 h-4 ${favorited ? 'fill-current' : ''}`} />
              {favorited ? 'Favorited' : 'Favorite'}
            </button>
          </div>
        </div>
      </section>

      {/* Chapter List */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Chapters ({manga.chapters.length})
        </h2>
        <div className="divide-y divide-slate-200 dark:divide-white/8 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] overflow-hidden">
          {[...manga.chapters].reverse().map((ch) => {
            const prog = readChapters.get(ch.chapterNumber);
            return (
              <button
                key={ch.chapterNumber}
                type="button"
                onClick={() =>
                  onNavigate({
                    view: 'manga-reader',
                    mangaId: manga.id,
                    chapter: ch.chapterNumber,
                  })
                }
                className="w-full px-5 py-4 flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-white/[0.04] text-left transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span className="font-mono font-semibold text-violet-600 dark:text-violet-400">
                      Chapter {String(ch.chapterNumber).padStart(2, '0')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{ch.languages.join(' / ')}</span>
                    {prog?.bookmarked && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-pink-500 font-medium">Bookmarked</span>
                      </>
                    )}
                  </div>
                  <p className="font-display text-base font-bold text-slate-900 dark:text-white truncate mt-0.5">
                    {ch.title}
                  </p>
                </div>

                <div className="text-right shrink-0 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {prog ? (
                    <span className="text-sky-600 dark:text-sky-400 font-medium">
                      Page {prog.pageNumber}/{prog.totalPages}
                    </span>
                  ) : (
                    <span>Read</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {similar.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            More Manga Like This
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
            {similar.map((item) => (
              <article
                key={item.id}
                onClick={() => onNavigate({ view: 'manga-detail', id: item.id })}
                className="group cursor-pointer space-y-2"
              >
                <div className="aspect-[3/4] rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10">
                  <ResilientImage
                    src={item.coverImage}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
                  {item.title}
                </h3>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
