import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Maximize,
  Minimize,
  Moon,
  Rows3,
  Sun,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { api, type MangaChapterResponse } from '../services/api.ts';
import type { MangaLanguage, MangaPageContent } from '../types/media.ts';
import type { AppRoute } from './Navbar.tsx';
import { ResilientImage } from './ResilientImage.tsx';

interface MangaReaderViewProps {
  mangaId: string;
  chapterNumber: number;
  onNavigate: (route: AppRoute) => void;
}

function IllustratedMangaPage({
  page,
  readerLight,
  zoom,
}: {
  page: MangaPageContent;
  readerLight: boolean;
  zoom: number;
}) {
  const widthPercent = Math.min(100, Math.max(60, zoom));
  const frameBg = readerLight ? 'bg-[#FDFCF7] text-slate-950 border-slate-300' : 'bg-[#12131F] text-slate-100 border-white/15';

  return (
    <div
      style={{ width: `${widthPercent}%` }}
      className={`mx-auto rounded-xl border shadow-xl overflow-hidden transition-[width] duration-200 ${frameBg}`}
    >
      {/* Page Header */}
      <div className="px-4 py-2 border-b border-current/10 flex items-center justify-between text-[11px] font-mono tabular-nums opacity-70">
        <span className="truncate">{page.sceneTitle}</span>
        <span>PAGE {String(page.pageNumber).padStart(2, '0')}</span>
      </div>

      {/* Authentic Multi-Panel Manga Layout */}
      <div className="p-3 sm:p-5 space-y-3 sm:space-y-4">
        {/* Hero Establishing Panel with Screentone & Artwork */}
        <div className="relative aspect-[16/10] rounded-lg overflow-hidden border-[3px] border-slate-950 dark:border-slate-200/80 bg-slate-950">
          <ResilientImage
            src={page.coverRef}
            alt={page.sceneTitle}
            className={`w-full h-full object-cover ${
              page.artVariant === 'ink-slash'
                ? 'contrast-125 grayscale-[35%] scale-105'
                : page.artVariant === 'duel-spread'
                  ? 'object-top saturate-125'
                  : 'object-center'
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25" />

          {/* First Panel Narrative Caption / Speech Bubble */}
          {page.panels[0] && (
            <div className="absolute inset-x-3 sm:inset-x-5 bottom-3 sm:bottom-4 flex flex-col gap-2 items-start">
              {page.panels[0].caption && (
                <div className="bg-slate-950/95 text-white px-3 py-1 text-[11px] font-mono tracking-wide border border-white/25">
                  {page.panels[0].caption}
                </div>
              )}
              <div className="max-w-md rounded-2xl bg-white text-slate-950 border-2 border-slate-950 px-4 py-2.5 text-sm sm:text-base font-semibold leading-snug shadow-lg">
                {page.panels[0].speaker && (
                  <span className="block text-[10px] font-mono text-violet-700 mb-0.5">
                    {page.panels[0].speaker}
                  </span>
                )}
                {page.panels[0].dialogue}
              </div>
            </div>
          )}

          {page.panels[0]?.sfx && (
            <span className="absolute top-3 right-4 font-display text-2xl sm:text-3xl font-extrabold italic text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] tracking-tight select-none">
              {page.panels[0].sfx}
            </span>
          )}
        </div>

        {/* Lower Action / Dialogue Panels Grid */}
        {page.panels.length > 1 && (
          <div
            className={`grid gap-3 sm:gap-4 ${
              page.panels.length === 2 ? 'grid-cols-1' : 'sm:grid-cols-2'
            }`}
          >
            {page.panels.slice(1).map((panel, idx) => (
              <div
                key={panel.id}
                className={`relative min-h-[168px] rounded-lg border-[3px] border-slate-950 dark:border-slate-200/80 p-4 flex flex-col justify-between overflow-hidden ${
                  panel.mood === 'action'
                    ? 'bg-gradient-to-br from-slate-900 via-[#191630] to-violet-950 text-white'
                    : panel.mood === 'mystery'
                      ? 'bg-gradient-to-br from-[#0F172A] to-[#1E1B4B] text-slate-100'
                      : readerLight
                        ? 'bg-slate-100 text-slate-950'
                        : 'bg-[#191B2D] text-slate-100'
                }`}
              >
                {/* Decorative Manga Speedlines SVG */}
                <svg
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 w-full h-full opacity-15"
                  viewBox="0 0 200 120"
                  preserveAspectRatio="none"
                >
                  {idx % 2 === 0 ? (
                    <g stroke="currentColor" strokeWidth="1">
                      <line x1="0" y1="0" x2="200" y2="30" />
                      <line x1="0" y1="20" x2="200" y2="45" />
                      <line x1="0" y1="90" x2="200" y2="70" />
                      <line x1="0" y1="120" x2="200" y2="95" />
                    </g>
                  ) : (
                    <g stroke="currentColor" strokeWidth="0.8">
                      <line x1="200" y1="0" x2="0" y2="40" />
                      <line x1="200" y1="60" x2="0" y2="85" />
                      <line x1="200" y1="120" x2="0" y2="105" />
                    </g>
                  )}
                </svg>

                <div className="relative z-10 flex items-center justify-between gap-2">
                  {panel.caption ? (
                    <span className="bg-slate-950 text-white px-2.5 py-0.5 text-[10px] font-mono">
                      {panel.caption}
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono opacity-65">
                      {panel.speaker || `PANEL ${idx + 2}`}
                    </span>
                  )}
                  {panel.sfx && (
                    <span className="font-display text-lg font-extrabold italic text-violet-300">
                      {panel.sfx}
                    </span>
                  )}
                </div>

                <div className="relative z-10 mt-4 rounded-2xl bg-white text-slate-950 border-2 border-slate-950 px-4 py-3 text-sm sm:text-base font-medium leading-relaxed shadow-md">
                  {panel.dialogue}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function MangaReaderView({
  mangaId,
  chapterNumber,
  onNavigate,
}: MangaReaderViewProps) {
  const { adminManga, profile, readingProgress, saveReadingProgress } = useAuth();
  const [data, setData] = useState<MangaChapterResponse | null>(null);
  const [language, setLanguage] = useState<MangaLanguage>(profile?.preferredMangaLang || 'English');
  const [mode, setMode] = useState<'vertical' | 'horizontal'>('vertical');
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(90);
  const [readerLight, setReaderLight] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const readerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const existing = readingProgress.find(
      (r) => r.mangaId === mangaId && r.chapterNumber === chapterNumber
    );
    if (existing) {
      setBookmarked(existing.bookmarked);
    } else {
      setBookmarked(false);
    }
  }, [mangaId, chapterNumber, readingProgress]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      const adminMatch = adminManga.find((m) => m.id === mangaId);
      if (adminMatch) {
        const ch = adminMatch.chapters[0];
        const activeLang: MangaLanguage = ch.languages.includes(language) ? language : ch.languages[0];
        setData({
          manga: {
            id: adminMatch.id,
            title: adminMatch.title,
            author: adminMatch.author,
            publisher: adminMatch.publisher,
            coverImage: adminMatch.coverImage,
            languages: adminMatch.languages,
          },
          chapter: {
            chapterNumber: ch.chapterNumber,
            title: ch.title,
            publishedAt: ch.publishedAt,
            availableLanguages: ch.languages,
            activeLanguage: activeLang,
            pages: ch.pagesByLanguage[activeLang] || [],
          },
          navigation: {
            prevChapter: null,
            nextChapter: null,
            allChapters: [{ chapterNumber: ch.chapterNumber, title: ch.title }],
          },
        });
        setCurrentPage(1);
        setLoading(false);
        return;
      }

      try {
        const res = await api.getMangaChapter(mangaId, chapterNumber, language);
        if (!active) return;
        setData(res);
        setLanguage(res.chapter.activeLanguage);
        setCurrentPage(1);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load manga chapter.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [mangaId, chapterNumber, language, adminManga]);

  // Persist reading progress whenever chapter/page/bookmark changes
  useEffect(() => {
    if (!data) return;
    const timer = setTimeout(() => {
      saveReadingProgress({
        mangaId: data.manga.id,
        mangaTitle: data.manga.title,
        coverImage: data.manga.coverImage,
        chapterNumber: data.chapter.chapterNumber,
        pageNumber: currentPage,
        totalPages: Math.max(1, data.chapter.pages.length),
        bookmarked,
        language: data.chapter.activeLanguage,
      }).catch(() => {});
    }, 900);
    return () => clearTimeout(timer);
  }, [data, currentPage, bookmarked, saveReadingProgress]);

  const toggleFullscreen = async () => {
    const el = readerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      await el.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  if (loading) {
    return <div className="h-[70vh] rounded-2xl bg-slate-200 dark:bg-white/8 animate-pulse" />;
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] p-10 text-center">
        <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
          {error || 'Chapter unavailable'}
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

  const totalPages = data.chapter.pages.length;
  const activeHorizontalPage = data.chapter.pages[currentPage - 1] || data.chapter.pages[0];

  return (
    <div
      ref={readerRef}
      className={`rounded-2xl border border-slate-200 dark:border-white/10 overflow-hidden ${
        readerLight ? 'bg-[#F3F2EC] text-slate-900' : 'bg-[#09090F] text-slate-100'
      }`}
    >
      {/* Reader Control Bar */}
      <div className="sticky top-0 z-20 px-4 sm:px-6 py-3 border-b border-current/10 bg-inherit/95 backdrop-blur-md flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate({ view: 'manga-detail', id: data.manga.id })}
            className="w-9 h-9 rounded-xl border border-current/15 flex items-center justify-center hover:border-violet-500 shrink-0"
            aria-label="Back to manga details"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-sm sm:text-base font-bold truncate">
              {data.manga.title}
            </h1>
            <p className="text-xs opacity-70 truncate tabular-nums">
              Ch. {data.chapter.chapterNumber}: {data.chapter.title} · Page {currentPage}/{totalPages}
            </p>
          </div>
        </div>

        {/* Reader Tools */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Chapter Jump */}
          <select
            aria-label="Select chapter"
            value={data.chapter.chapterNumber}
            onChange={(e) =>
              onNavigate({
                view: 'manga-reader',
                mangaId: data.manga.id,
                chapter: Number(e.target.value),
              })
            }
            className="h-9 px-2.5 rounded-lg border border-current/15 bg-transparent font-medium focus:outline-none"
          >
            {data.navigation.allChapters.map((c) => (
              <option
                key={c.chapterNumber}
                value={c.chapterNumber}
                className="bg-[#11121E] text-white"
              >
                Ch. {c.chapterNumber}
              </option>
            ))}
          </select>

          {/* Language Selector (only languages available for this chapter) */}
          {data.chapter.availableLanguages.length > 1 && (
            <select
              aria-label="Manga language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as MangaLanguage)}
              className="h-9 px-2.5 rounded-lg border border-current/15 bg-transparent font-medium focus:outline-none"
            >
              {data.chapter.availableLanguages.map((lang) => (
                <option key={lang} value={lang} className="bg-[#11121E] text-white">
                  {lang === 'Hindi' ? 'Hindi (हिन्दी)' : 'English'}
                </option>
              ))}
            </select>
          )}

          {/* Reading Mode Toggle */}
          <div className="flex items-center rounded-lg border border-current/15 p-0.5">
            <button
              type="button"
              onClick={() => setMode('vertical')}
              className={`px-2.5 py-1 rounded-md flex items-center gap-1 font-medium ${
                mode === 'vertical' ? 'bg-violet-600 text-white' : 'opacity-75 hover:opacity-100'
              }`}
            >
              <Rows3 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Vertical</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('horizontal')}
              className={`px-2.5 py-1 rounded-md flex items-center gap-1 font-medium ${
                mode === 'horizontal' ? 'bg-violet-600 text-white' : 'opacity-75 hover:opacity-100'
              }`}
            >
              <Columns2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Page</span>
            </button>
          </div>

          {/* Zoom Controls */}
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => setZoom((z) => Math.max(60, z - 10))}
            className="w-9 h-9 rounded-lg border border-current/15 flex items-center justify-center hover:border-violet-500"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="font-mono text-[11px] tabular-nums w-9 text-center">{zoom}%</span>
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => setZoom((z) => Math.min(100, z + 10))}
            className="w-9 h-9 rounded-lg border border-current/15 flex items-center justify-center hover:border-violet-500"
          >
            <ZoomIn className="w-4 h-4" />
          </button>

          {/* Reader Light/Dark Canvas */}
          <button
            type="button"
            aria-label={readerLight ? 'Dark reader mode' : 'Light reader mode'}
            onClick={() => setReaderLight((v) => !v)}
            className="w-9 h-9 rounded-lg border border-current/15 flex items-center justify-center hover:border-violet-500"
          >
            {readerLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-amber-400" />}
          </button>

          {/* Bookmark Chapter */}
          <button
            type="button"
            aria-label={bookmarked ? 'Remove chapter bookmark' : 'Bookmark chapter'}
            onClick={() => setBookmarked((b) => !b)}
            className={`h-9 px-3 rounded-lg border flex items-center gap-1.5 font-semibold ${
              bookmarked
                ? 'border-pink-500 bg-pink-500/20 text-pink-400'
                : 'border-current/15 hover:border-pink-500'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${bookmarked ? 'fill-current' : ''}`} />
            <span className="hidden lg:inline">{bookmarked ? 'Bookmarked' : 'Bookmark'}</span>
          </button>

          <button
            type="button"
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen reader'}
            onClick={toggleFullscreen}
            className="w-9 h-9 rounded-lg border border-current/15 flex items-center justify-center hover:border-violet-500"
          >
            {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Reading Canvas */}
      <div className="p-4 sm:p-8 max-w-4xl mx-auto">
        {mode === 'vertical' ? (
          <div className="space-y-8">
            {data.chapter.pages.map((page) => (
              <div
                key={page.pageNumber}
                onMouseEnter={() => setCurrentPage(page.pageNumber)}
                onClick={() => setCurrentPage(page.pageNumber)}
              >
                <IllustratedMangaPage page={page} readerLight={readerLight} zoom={zoom} />
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-6">
            {activeHorizontalPage && (
              <IllustratedMangaPage
                page={activeHorizontalPage}
                readerLight={readerLight}
                zoom={zoom}
              />
            )}

            {/* Page Navigation Bar */}
            <div className="flex items-center justify-center gap-4">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="h-10 px-4 rounded-xl border border-current/20 text-sm font-semibold disabled:opacity-35 flex items-center gap-1.5"
              >
                <ChevronLeft className="w-4 h-4" />
                Prev Page
              </button>
              <span className="font-mono text-sm tabular-nums">
                {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="h-10 px-4 rounded-xl bg-violet-600 text-white text-sm font-semibold disabled:opacity-35 flex items-center gap-1.5"
              >
                Next Page
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Chapter Footer Navigation */}
        <div className="mt-10 pt-6 border-t border-current/12 flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            disabled={!data.navigation.prevChapter}
            onClick={() =>
              data.navigation.prevChapter &&
              onNavigate({
                view: 'manga-reader',
                mangaId: data.manga.id,
                chapter: data.navigation.prevChapter,
              })
            }
            className="h-10 px-4 rounded-xl border border-current/20 text-sm font-semibold disabled:opacity-35 flex items-center gap-2"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous Chapter
          </button>

          <div className="text-xs opacity-70 flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5" />
            {data.manga.publisher} · Progress auto-saved
          </div>

          <button
            type="button"
            disabled={!data.navigation.nextChapter}
            onClick={() =>
              data.navigation.nextChapter &&
              onNavigate({
                view: 'manga-reader',
                mangaId: data.manga.id,
                chapter: data.navigation.nextChapter,
              })
            }
            className="h-10 px-5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold disabled:opacity-35 flex items-center gap-2"
          >
            Next Chapter
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
