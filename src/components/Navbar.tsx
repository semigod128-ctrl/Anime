import {
  BookOpen,
  CalendarClock,
  Film,
  Home,
  Library,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { useTheme } from '../context/ThemeContext.tsx';

export type AppRoute =
  | { view: 'home' }
  | { view: 'anime'; genre?: string; format?: string }
  | { view: 'anime-detail'; id: string }
  | { view: 'watch'; animeId: string; episode: number }
  | { view: 'seasonal' }
  | { view: 'manga'; genre?: string }
  | { view: 'manga-detail'; id: string }
  | { view: 'manga-reader'; mangaId: string; chapter: number }
  | { view: 'schedule'; day?: string }
  | { view: 'library'; tab?: string }
  | { view: 'admin' };

interface NavbarProps {
  route: AppRoute;
  onNavigate: (next: AppRoute) => void;
  onOpenSearch: () => void;
}

export function BrandLogo() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="64" height="64" rx="14" className="fill-violet-600 dark:fill-[#15162B]" />
      <path
        d="M15 48L29.5 14H34.5L49 48H41.4L38.4 40.5H25.6L22.6 48H15ZM28.4 34.4H35.6L32 25.2L28.4 34.4Z"
        className="fill-white dark:fill-violet-400"
      />
      <path d="M46 13L51 18L46 23L41 18L46 13Z" className="fill-sky-300 dark:fill-sky-400" />
    </svg>
  );
}

export function Navbar({ route, onNavigate, onOpenSearch }: NavbarProps) {
  const { user, profile, isAdmin, loginWithGoogle } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { id: string; label: string; active: boolean; target: AppRoute }[] = [
    { id: 'home', label: 'Home', active: route.view === 'home', target: { view: 'home' } },
    {
      id: 'anime',
      label: 'Anime',
      active:
        route.view === 'anime' ||
        route.view === 'anime-detail' ||
        route.view === 'watch' ||
        route.view === 'seasonal',
      target: { view: 'anime' },
    },
    {
      id: 'manga',
      label: 'Manga',
      active: route.view === 'manga' || route.view === 'manga-detail' || route.view === 'manga-reader',
      target: { view: 'manga' },
    },
    {
      id: 'schedule',
      label: 'Schedule',
      active: route.view === 'schedule',
      target: { view: 'schedule' },
    },
    {
      id: 'library',
      label: 'Library',
      active: route.view === 'library',
      target: { view: 'library' },
    },
  ];

  const handleNav = (next: AppRoute) => {
    onNavigate(next);
    setMobileMenuOpen(false);
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-white/8 bg-[#F8F9FC]/90 dark:bg-[#09090F]/90 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6 lg:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNav({ view: 'home' })}
            className="flex items-center gap-2.5 text-slate-900 dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-lg"
          >
            <BrandLogo />
            <span className="font-display text-lg font-extrabold tracking-tight">ANIMEVERSE</span>
          </button>

          {/* Zone 2: Clean Single-Line Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.target)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded ${
                  item.active
                    ? 'text-violet-700 dark:text-white font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.label}
                {item.active && (
                  <span className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-violet-600 dark:bg-violet-400" />
                )}
              </button>
            ))}
            {isAdmin && (
              <button
                type="button"
                onClick={() => handleNav({ view: 'admin' })}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5 ${
                  route.view === 'admin'
                    ? 'text-violet-700 dark:text-sky-400 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Admin
              </button>
            )}
          </nav>

          {/* Zone 3: Search, Theme Toggle & Account Action */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Search anime, movies, manga, and genres"
              className="h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#121322] text-slate-600 dark:text-slate-300 hover:border-violet-500/60 hover:text-slate-900 dark:hover:text-white transition-colors flex items-center gap-2 text-sm whitespace-nowrap shrink-0"
            >
              <Search className="w-4 h-4" />
              <span className="hidden lg:inline text-xs text-slate-500 dark:text-slate-400">
                Search...
              </span>
              <kbd className="hidden xl:inline font-mono text-[11px] text-slate-400 dark:text-slate-500">
                /
              </kbd>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="w-10 h-10 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#121322] text-slate-700 dark:text-slate-200 hover:border-violet-500/60 transition-colors flex items-center justify-center shrink-0"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-violet-700" />}
            </button>

            {user ? (
              <button
                type="button"
                onClick={() => handleNav({ view: 'library' })}
                className="h-10 px-3.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                {profile?.photoURL ? (
                  <img
                    src={profile.photoURL}
                    alt={profile.displayName}
                    referrerPolicy="no-referrer"
                    className="w-5 h-5 rounded-full object-cover"
                  />
                ) : (
                  <User className="w-4 h-4" />
                )}
                <span className="hidden sm:inline max-w-[110px] truncate">
                  {profile?.displayName || 'Profile'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={loginWithGoogle}
                className="h-10 px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden w-10 h-10 rounded-xl border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-700 dark:text-slate-200"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Collapsible Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E0F1A] px-4 py-4 space-y-2">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.target)}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium ${
                  item.active
                    ? 'bg-violet-600/15 text-violet-700 dark:text-violet-300'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleNav({ view: 'seasonal' })}
              className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5"
            >
              Seasonal Charts (AniList)
            </button>
            <button
              type="button"
              onClick={() => handleNav({ view: 'anime', format: 'Movie' })}
              className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5"
            >
              Anime Movies
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => handleNav({ view: 'admin' })}
                className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium text-sky-600 dark:text-sky-400 hover:bg-slate-100 dark:hover:bg-white/5"
              >
                Admin Dashboard
              </button>
            )}
          </div>
        )}
      </header>

      {/* Mobile Bottom Navigation (56px height, well below 15% mobile sticky cap) */}
      <nav
        aria-label="Mobile quick navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 h-14 border-t border-slate-200 dark:border-white/10 bg-[#F8F9FC]/95 dark:bg-[#09090F]/95 backdrop-blur-md grid grid-cols-5"
      >
        {[
          { label: 'Home', icon: Home, active: route.view === 'home', target: { view: 'home' } as AppRoute },
          {
            label: 'Anime',
            icon: Film,
            active: route.view === 'anime' || route.view === 'anime-detail' || route.view === 'watch',
            target: { view: 'anime' } as AppRoute,
          },
          {
            label: 'Manga',
            icon: BookOpen,
            active: route.view === 'manga' || route.view === 'manga-detail' || route.view === 'manga-reader',
            target: { view: 'manga' } as AppRoute,
          },
          {
            label: 'Schedule',
            icon: CalendarClock,
            active: route.view === 'schedule',
            target: { view: 'schedule' } as AppRoute,
          },
          {
            label: 'Library',
            icon: Library,
            active: route.view === 'library',
            target: { view: 'library' } as AppRoute,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.label}
              type="button"
              onClick={() => handleNav(tab.target)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                tab.active
                  ? 'text-violet-600 dark:text-violet-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
