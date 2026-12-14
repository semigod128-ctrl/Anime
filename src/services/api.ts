import type {
  AnimeItem,
  DailyScheduleResponse,
  DayOfWeek,
  GenreInfo,
  MangaItem,
  MangaLanguage,
  MangaPageContent,
  ScheduleReleaseItem,
  SeasonalAnimeItem,
} from '../types/media.ts';

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(body.error || `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export interface HomePayload {
  featured: AnimeItem[];
  trending: AnimeItem[];
  recentlyUpdated: AnimeItem[];
  popularManga: MangaItem[];
  todaySchedule: ScheduleReleaseItem[];
  upNext: ScheduleReleaseItem[];
  today: DayOfWeek;
  genres: GenreInfo[];
}

export interface AnimeListParams {
  q?: string;
  genre?: string;
  status?: string;
  format?: string;
  audio?: string;
  sort?: string;
  includeJikan?: boolean;
  page?: number;
  limit?: number;
}

export interface MangaChapterResponse {
  manga: {
    id: string;
    title: string;
    author: string;
    publisher: string;
    coverImage: string;
    languages: MangaLanguage[];
  };
  chapter: {
    chapterNumber: number;
    title: string;
    publishedAt: string;
    availableLanguages: MangaLanguage[];
    activeLanguage: MangaLanguage;
    pages: MangaPageContent[];
  };
  navigation: {
    prevChapter: number | null;
    nextChapter: number | null;
    allChapters: { chapterNumber: number; title: string }[];
  };
}

export interface GlobalSearchResponse {
  anime: AnimeItem[];
  movies: AnimeItem[];
  manga: MangaItem[];
  genres: string[];
  jikan: AnimeItem[];
  popularSearches: string[];
}

export interface PlatformStats {
  totalAnime: number;
  totalEpisodes: number;
  totalManga: number;
  totalChapters: number;
  totalScheduledDrops: number;
  totalGenres: number;
  licensedProviders: string[];
}

export const api = {
  getHome: () => fetchJson<HomePayload>('/api/home'),

  getAnimeList: (params: AnimeListParams = {}) => {
    const search = new URLSearchParams();
    if (params.q) search.set('q', params.q);
    if (params.genre && params.genre !== 'All') search.set('genre', params.genre);
    if (params.status && params.status !== 'All') search.set('status', params.status);
    if (params.format && params.format !== 'All') search.set('format', params.format);
    if (params.audio && params.audio !== 'All') search.set('audio', params.audio);
    if (params.sort) search.set('sort', params.sort);
    if (params.includeJikan) search.set('includeJikan', 'true');
    if (params.page) search.set('page', String(params.page));
    if (params.limit) search.set('limit', String(params.limit));
    return fetchJson<{ items: AnimeItem[]; total: number; page: number; totalPages: number }>(
      `/api/anime?${search.toString()}`
    );
  },

  getAnimeDetail: (id: string) =>
    fetchJson<{ anime: AnimeItem; similar: AnimeItem[] }>(`/api/anime/${encodeURIComponent(id)}`),

  getMangaList: (params: { q?: string; genre?: string; status?: string; lang?: string; sort?: string } = {}) => {
    const search = new URLSearchParams();
    if (params.q) search.set('q', params.q);
    if (params.genre && params.genre !== 'All') search.set('genre', params.genre);
    if (params.status && params.status !== 'All') search.set('status', params.status);
    if (params.lang && params.lang !== 'All') search.set('lang', params.lang);
    if (params.sort) search.set('sort', params.sort);
    return fetchJson<{ items: MangaItem[]; total: number }>(`/api/manga?${search.toString()}`);
  },

  getMangaDetail: (id: string) =>
    fetchJson<{ manga: MangaItem; similar: MangaItem[] }>(`/api/manga/${encodeURIComponent(id)}`),

  getMangaChapter: (id: string, chapter: number, lang: MangaLanguage = 'English') =>
    fetchJson<MangaChapterResponse>(
      `/api/manga/${encodeURIComponent(id)}/chapters/${chapter}?lang=${encodeURIComponent(lang)}`
    ),

  getDailySchedule: (type: 'all' | 'anime' | 'manga' = 'all') =>
    fetchJson<DailyScheduleResponse>(`/api/schedule?type=${type}`),

  getScheduleByDay: (day: DayOfWeek | 'today', type: 'all' | 'anime' | 'manga' = 'all') =>
    fetchJson<{
      serverTimeIso: string;
      today: DayOfWeek;
      selectedDay: DayOfWeek;
      releases: ScheduleReleaseItem[];
      upNext: ScheduleReleaseItem[];
    }>(`/api/schedule/${day}?type=${type}`),

  globalSearch: (q: string, includeJikan = false) =>
    fetchJson<GlobalSearchResponse>(
      `/api/search?q=${encodeURIComponent(q)}&includeJikan=${includeJikan ? 'true' : 'false'}`
    ),

  getGenres: () => fetchJson<{ genres: GenreInfo[] }>('/api/genres'),

  getStats: () => fetchJson<PlatformStats>('/api/stats'),

  getSeasonalAnime: (params: {
    season?: 'WINTER' | 'SPRING' | 'SUMMER' | 'FALL';
    year?: number;
    genre?: string;
    studio?: string;
    hindiOnly?: boolean;
  } = {}) => {
    const search = new URLSearchParams();
    if (params.season) search.set('season', params.season);
    if (params.year) search.set('year', String(params.year));
    if (params.genre && params.genre !== 'All') search.set('genre', params.genre);
    if (params.studio && params.studio !== 'All') search.set('studio', params.studio);
    if (params.hindiOnly) search.set('hindiOnly', 'true');
    return fetchJson<{
      season: 'WINTER' | 'SPRING' | 'SUMMER' | 'FALL';
      year: number;
      liveSource: 'anilist' | 'curated-fallback';
      total: number;
      studios: string[];
      items: SeasonalAnimeItem[];
    }>(`/api/seasonal?${search.toString()}`);
  },
};
