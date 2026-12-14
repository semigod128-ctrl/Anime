import { useCallback, useEffect, useState } from 'react';
import { AdminDashboardView } from './components/AdminDashboardView.tsx';
import { AnimeCatalogView } from './components/AnimeCatalogView.tsx';
import { AnimeDetailView } from './components/AnimeDetailView.tsx';
import { DailyScheduleView } from './components/DailyScheduleView.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { HomeView } from './components/HomeView.tsx';
import { LibraryProfileView } from './components/LibraryProfileView.tsx';
import { MangaCatalogView } from './components/MangaCatalogView.tsx';
import { MangaDetailView } from './components/MangaDetailView.tsx';
import { MangaReaderView } from './components/MangaReaderView.tsx';
import { BrandLogo, Navbar, type AppRoute } from './components/Navbar.tsx';
import { SearchModal } from './components/SearchModal.tsx';
import { SeasonalChartView } from './components/SeasonalChartView.tsx';
import { VideoPlayerView } from './components/VideoPlayerView.tsx';
import { AuthProvider } from './context/AuthContext.tsx';
import { ThemeProvider } from './context/ThemeContext.tsx';

function routeToHash(route: AppRoute): string {
  switch (route.view) {
    case 'home':
      return '#/';
    case 'anime': {
      const params = new URLSearchParams();
      if (route.genre) params.set('genre', route.genre);
      if (route.format) params.set('format', route.format);
      const qs = params.toString();
      return `#/anime${qs ? `?${qs}` : ''}`;
    }
    case 'anime-detail':
      return `#/anime/${encodeURIComponent(route.id)}`;
    case 'watch':
      return `#/watch/${encodeURIComponent(route.animeId)}/${route.episode}`;
    case 'seasonal':
      return '#/seasonal';
    case 'manga':
      return route.genre ? `#/manga?genre=${encodeURIComponent(route.genre)}` : '#/manga';
    case 'manga-detail':
      return `#/manga/${encodeURIComponent(route.id)}`;
    case 'manga-reader':
      return `#/read/${encodeURIComponent(route.mangaId)}/${route.chapter}`;
    case 'schedule':
      return route.day ? `#/schedule/${encodeURIComponent(route.day)}` : '#/schedule';
    case 'library':
      return route.tab ? `#/library/${encodeURIComponent(route.tab)}` : '#/library';
    case 'admin':
      return '#/admin';
  }
}

function hashToRoute(hash: string): AppRoute {
  const clean = hash.replace(/^#\/?/, '');
  const [pathPart, queryPart] = clean.split('?');
  const segments = pathPart.split('/').filter(Boolean);
  const params = new URLSearchParams(queryPart || '');

  if (segments.length === 0) return { view: 'home' };
  const [first, second, third] = segments;

  if (first === 'anime') {
    if (second) return { view: 'anime-detail', id: decodeURIComponent(second) };
    return {
      view: 'anime',
      genre: params.get('genre') || undefined,
      format: params.get('format') || undefined,
    };
  }
  if (first === 'watch' && second) {
    return {
      view: 'watch',
      animeId: decodeURIComponent(second),
      episode: Math.max(1, Number.parseInt(third || '1', 10) || 1),
    };
  }
  if (first === 'seasonal') {
    return { view: 'seasonal' };
  }
  if (first === 'manga') {
    if (second) return { view: 'manga-detail', id: decodeURIComponent(second) };
    return { view: 'manga', genre: params.get('genre') || undefined };
  }
  if (first === 'read' && second) {
    return {
      view: 'manga-reader',
      mangaId: decodeURIComponent(second),
      chapter: Math.max(1, Number.parseInt(third || '1', 10) || 1),
    };
  }
  if (first === 'schedule') {
    return { view: 'schedule', day: second ? decodeURIComponent(second) : undefined };
  }
  if (first === 'library') {
    return { view: 'library', tab: second ? decodeURIComponent(second) : undefined };
  }
  if (first === 'admin') {
    return { view: 'admin' };
  }
  return { view: 'home' };
}

function AnimeverseShell() {
  const [route, setRoute] = useState<AppRoute>(() => hashToRoute(window.location.hash));
  const [searchOpen, setSearchOpen] = useState(false);

  const navigate = useCallback((next: AppRoute) => {
    setRoute(next);
    const targetHash = routeToHash(next);
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onHashChange = () => setRoute(hashToRoute(window.location.hash));
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Keyboard shortcuts for Global Search (/ or Cmd/Ctrl+K)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      } else if (!isTyping && e.key === '/') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FC] dark:bg-[#09090F] text-slate-900 dark:text-slate-100 pb-16 md:pb-0">
      <Navbar route={route} onNavigate={navigate} onOpenSearch={() => setSearchOpen(true)} />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9">
        {route.view === 'home' && <HomeView onNavigate={navigate} />}
        {route.view === 'anime' && (
          <AnimeCatalogView
            initialGenre={route.genre}
            initialFormat={route.format}
            onNavigate={navigate}
          />
        )}
        {route.view === 'anime-detail' && (
          <AnimeDetailView animeId={route.id} onNavigate={navigate} />
        )}
        {route.view === 'watch' && (
          <VideoPlayerView
            animeId={route.animeId}
            episodeNumber={route.episode}
            onNavigate={navigate}
          />
        )}
        {route.view === 'seasonal' && <SeasonalChartView />}
        {route.view === 'manga' && (
          <MangaCatalogView initialGenre={route.genre} onNavigate={navigate} />
        )}
        {route.view === 'manga-detail' && (
          <MangaDetailView mangaId={route.id} onNavigate={navigate} />
        )}
        {route.view === 'manga-reader' && (
          <MangaReaderView
            mangaId={route.mangaId}
            chapterNumber={route.chapter}
            onNavigate={navigate}
          />
        )}
        {route.view === 'schedule' && (
          <DailyScheduleView initialDay={route.day} onNavigate={navigate} />
        )}
        {route.view === 'library' && (
          <LibraryProfileView initialTab={route.tab} onNavigate={navigate} />
        )}
        {route.view === 'admin' && <AdminDashboardView onNavigate={navigate} />}
      </main>

      <footer className="border-t border-slate-200/80 dark:border-white/8 mt-16">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 text-slate-900 dark:text-white">
              <BrandLogo />
              <span className="font-display text-base font-extrabold tracking-tight">
                ANIMEVERSE
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
              Licensed anime discovery, MANGA Plus-inspired reading, and daily release timings. All playback previews use legally authorized open-license streams.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-600 dark:text-slate-400">
            <button type="button" onClick={() => navigate({ view: 'anime' })} className="hover:text-violet-500">
              Anime Catalog
            </button>
            <button type="button" onClick={() => navigate({ view: 'seasonal' })} className="hover:text-violet-500">
              Seasonal Charts
            </button>
            <button
              type="button"
              onClick={() => navigate({ view: 'anime', format: 'Movie' })}
              className="hover:text-violet-500"
            >
              Movies
            </button>
            <button type="button" onClick={() => navigate({ view: 'manga' })} className="hover:text-violet-500">
              Manga Hub
            </button>
            <button type="button" onClick={() => navigate({ view: 'schedule' })} className="hover:text-violet-500">
              Daily Schedule
            </button>
            <button type="button" onClick={() => navigate({ view: 'library' })} className="hover:text-violet-500">
              My Library
            </button>
          </div>
        </div>
      </footer>

      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={navigate}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <AnimeverseShell />
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
