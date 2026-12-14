export type AudioLanguage = 'Japanese' | 'English' | 'Hindi';
export type SubtitleLanguage = 'English' | 'Hindi';
export type MangaLanguage = 'English' | 'Hindi';
export type DayOfWeek =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

export interface VideoSource {
  language: AudioLanguage;
  hlsUrl?: string;
  mp4Url: string;
  qualities: string[];
  provider: string;
  licenseNote: string;
}

export interface SubtitleTrack {
  language: SubtitleLanguage;
  langCode: 'en' | 'hi';
  vttUrl: string;
}

export interface Episode {
  id: string;
  episodeNumber: number;
  title: string;
  synopsis: string;
  durationSeconds: number;
  airedAt: string;
  thumbnail: string;
  videoSources: VideoSource[];
  subtitles: SubtitleTrack[];
}

export interface AnimeItem {
  id: string;
  title: string;
  altTitle: string;
  synopsis: string;
  genres: string[];
  releaseYear: number;
  studio: string;
  rating: number;
  status: 'Ongoing' | 'Completed';
  format: 'TV' | 'Movie';
  totalEpisodes: number;
  popularity: number;
  coverImage: string;
  bannerImage: string;
  licensedProvider: string;
  audioLanguages: AudioLanguage[];
  subtitleLanguages: SubtitleLanguage[];
  featured?: boolean;
  latestEpisodeUpdatedAt: string;
  episodes: Episode[];
  source?: 'catalog' | 'admin' | 'jikan';
  externalUrl?: string;
}

export interface MangaPanel {
  id: string;
  speaker?: string;
  caption?: string;
  dialogue: string;
  sfx?: string;
  mood: 'action' | 'dramatic' | 'calm' | 'mystery';
}

export interface MangaPageContent {
  pageNumber: number;
  sceneTitle: string;
  artVariant: 'cover-crop' | 'ink-slash' | 'city-panel' | 'duel-spread' | 'lantern-hall';
  coverRef: string;
  panels: MangaPanel[];
}

export interface MangaChapter {
  chapterNumber: number;
  title: string;
  publishedAt: string;
  languages: MangaLanguage[];
  pagesByLanguage: Partial<Record<MangaLanguage, MangaPageContent[]>>;
}

export interface MangaItem {
  id: string;
  title: string;
  altTitle: string;
  author: string;
  artist: string;
  description: string;
  genres: string[];
  status: 'Ongoing' | 'Completed';
  rating: number;
  popularity: number;
  latestChapter: number;
  updatedAt: string;
  coverImage: string;
  publisher: string;
  languages: MangaLanguage[];
  featured?: boolean;
  chapters: MangaChapter[];
  source?: 'catalog' | 'admin';
}

export interface ScheduleReleaseItem {
  id: string;
  mediaType: 'anime' | 'manga';
  mediaId: string;
  title: string;
  altTitle: string;
  releaseNumberLabel: string;
  releaseNumber: number;
  releaseTitle: string;
  dayOfWeek: DayOfWeek;
  timeUtc: string; // "HH:MM"
  timeJst: string; // "HH:MM JST"
  timeIst: string; // "HH:MM IST"
  nextReleaseIso: string;
  isReleasedToday: boolean;
  coverImage: string;
  provider: string;
  genres: string[];
  audioLanguages?: AudioLanguage[];
  subtitleLanguages?: SubtitleLanguage[];
  mangaLanguages?: MangaLanguage[];
}

export interface DailyScheduleResponse {
  serverTimeIso: string;
  today: DayOfWeek;
  totalReleases: number;
  upNext: ScheduleReleaseItem[];
  days: Record<DayOfWeek, ScheduleReleaseItem[]>;
}

export interface GenreInfo {
  slug: string;
  name: string;
  animeCount: number;
  mangaCount: number;
  accent: string;
}

export interface LibraryEntry {
  id: string;
  userId: string;
  itemId: string;
  mediaType: 'anime' | 'manga';
  listType: 'watchlist' | 'favorite' | 'completed' | 'saved_manga';
  title: string;
  coverImage: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface WatchHistoryRecord {
  id: string;
  userId: string;
  animeId: string;
  animeTitle: string;
  coverImage: string;
  episodeNumber: number;
  episodeTitle: string;
  progressSeconds: number;
  durationSeconds: number;
  completed: boolean;
  updatedAt: string;
}

export interface ReadingProgressRecord {
  id: string;
  userId: string;
  mangaId: string;
  mangaTitle: string;
  coverImage: string;
  chapterNumber: number;
  pageNumber: number;
  totalPages: number;
  bookmarked: boolean;
  language: MangaLanguage;
  updatedAt: string;
}

export interface ReminderRecord {
  id: string;
  scheduleId: string;
  title: string;
  mediaType: 'anime' | 'manga';
  releaseDay: DayOfWeek;
}

export interface SeasonalAnimeItem {
  id: string;
  anilistId: number;
  title: string;
  nativeTitle: string;
  synopsis: string;
  season: 'WINTER' | 'SPRING' | 'SUMMER' | 'FALL';
  seasonYear: number;
  format: 'TV' | 'Movie';
  status: 'Airing' | 'Upcoming' | 'Completed';
  episodes: number | null;
  score: number;
  popularity: number;
  genres: string[];
  studio: string;
  coverImage: string;
  bannerImage: string;
  trailerYoutubeId?: string;
  nextAiringEpisode: {
    episode: number;
    airingAtIso: string;
  } | null;
  streamingLinks: { site: string; url: string }[];
  audioLanguages: AudioLanguage[];
  hasHindiDub: boolean;
  anilistUrl?: string;
  source: 'anilist-live' | 'curated-research';
}

