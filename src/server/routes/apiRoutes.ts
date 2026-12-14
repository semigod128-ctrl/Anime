import { Router } from 'express';
import type {
  DailyScheduleResponse,
  DayOfWeek,
  GenreInfo,
  MangaLanguage,
  ScheduleReleaseItem,
} from '../../types/media.ts';
import {
  ANIME_CATALOG,
  GENRES,
  MANGA_CATALOG,
  WEEKLY_SCHEDULE_BLUEPRINT,
  generateEpisodeVtt,
} from '../data/catalogData.ts';
import { fetchSeasonalAnime, type AnimeSeason } from '../services/anilistService.ts';
import { fetchJikanAnime } from '../services/jikanService.ts';

const router = Router();

const DAY_ORDER: DayOfWeek[] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

const JS_DAY_TO_ENUM: DayOfWeek[] = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

const DAY_INDEX_FROM_SUN: Record<DayOfWeek, number> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatOffsetTime(hourUtc: number, minuteUtc: number, offsetMinutes: number, suffix: string): string {
  const total = ((hourUtc * 60 + minuteUtc + offsetMinutes) % 1440 + 1440) % 1440;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${pad2(h)}:${pad2(m)} ${suffix}`;
}

function buildSchedulePayload(mediaTypeFilter?: string): DailyScheduleResponse {
  const now = new Date();
  const todayIndex = now.getUTCDay();
  const today = JS_DAY_TO_ENUM[todayIndex];

  const days: Record<DayOfWeek, ScheduleReleaseItem[]> = {
    monday: [],
    tuesday: [],
    wednesday: [],
    thursday: [],
    friday: [],
    saturday: [],
    sunday: [],
  };

  const allEnriched: ScheduleReleaseItem[] = [];

  for (const entry of WEEKLY_SCHEDULE_BLUEPRINT) {
    if (mediaTypeFilter === 'anime' && entry.mediaType !== 'anime') continue;
    if (mediaTypeFilter === 'manga' && entry.mediaType !== 'manga') continue;

    const targetDow = DAY_INDEX_FROM_SUN[entry.dayOfWeek];
    let diffDays = (targetDow - todayIndex + 7) % 7;

    const candidate = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() + diffDays,
        entry.hourUtc,
        entry.minuteUtc,
        0,
        0
      )
    );

    const isReleasedToday = diffDays === 0 && candidate.getTime() <= now.getTime();

    // If today's release already aired earlier today, nextReleaseIso points to next week's slot
    const nextOccurrence = isReleasedToday
      ? new Date(candidate.getTime() + 7 * 86400_000)
      : candidate;

    const item: ScheduleReleaseItem = {
      id: entry.id,
      mediaType: entry.mediaType,
      mediaId: entry.mediaId,
      title: entry.title,
      altTitle: entry.altTitle,
      releaseNumberLabel: entry.mediaType === 'anime' ? `EP ${entry.releaseNumber}` : `CH ${entry.releaseNumber}`,
      releaseNumber: entry.releaseNumber,
      releaseTitle: entry.releaseTitle,
      dayOfWeek: entry.dayOfWeek,
      timeUtc: `${pad2(entry.hourUtc)}:${pad2(entry.minuteUtc)}`,
      timeJst: formatOffsetTime(entry.hourUtc, entry.minuteUtc, 540, 'JST'),
      timeIst: formatOffsetTime(entry.hourUtc, entry.minuteUtc, 330, 'IST'),
      nextReleaseIso: nextOccurrence.toISOString(),
      isReleasedToday,
      coverImage: entry.coverImage,
      provider: entry.provider,
      genres: entry.genres,
      audioLanguages: entry.audioLanguages,
      subtitleLanguages: entry.subtitleLanguages,
      mangaLanguages: entry.mangaLanguages,
    };

    days[entry.dayOfWeek].push(item);
    allEnriched.push(item);
  }

  for (const d of DAY_ORDER) {
    days[d].sort((a, b) => a.timeUtc.localeCompare(b.timeUtc));
  }

  const upNext = [...allEnriched]
    .sort((a, b) => new Date(a.nextReleaseIso).getTime() - new Date(b.nextReleaseIso).getTime())
    .slice(0, 6);

  return {
    serverTimeIso: now.toISOString(),
    today,
    totalReleases: allEnriched.length,
    upNext,
    days,
  };
}

router.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'animeverse-api', timestamp: new Date().toISOString() });
});

router.get('/home', (_req, res) => {
  const featured = ANIME_CATALOG.filter((a) => a.featured);
  const trending = [...ANIME_CATALOG].sort((a, b) => b.popularity - a.popularity).slice(0, 6);
  const recentlyUpdated = [...ANIME_CATALOG]
    .sort(
      (a, b) =>
        new Date(b.latestEpisodeUpdatedAt).getTime() - new Date(a.latestEpisodeUpdatedAt).getTime()
    )
    .slice(0, 6);
  const popularManga = [...MANGA_CATALOG].sort((a, b) => b.popularity - a.popularity);
  const schedule = buildSchedulePayload();

  res.json({
    featured,
    trending,
    recentlyUpdated,
    popularManga,
    todaySchedule: schedule.days[schedule.today],
    upNext: schedule.upNext.slice(0, 4),
    today: schedule.today,
    genres: buildGenres(),
  });
});

function buildGenres(): GenreInfo[] {
  const accents = [
    '#8B5CF6',
    '#38BDF8',
    '#F472B6',
    '#F59E0B',
    '#6366F1',
    '#14B8A6',
    '#A855F7',
    '#EF4444',
    '#10B981',
    '#EC4899',
  ];
  return GENRES.map((name, idx) => ({
    slug: name.toLowerCase().replace(/\s+/g, '-'),
    name,
    animeCount: ANIME_CATALOG.filter((a) => a.genres.includes(name)).length,
    mangaCount: MANGA_CATALOG.filter((m) => m.genres.includes(name)).length,
    accent: accents[idx % accents.length],
  }));
}

router.get('/genres', (_req, res) => {
  res.json({ genres: buildGenres() });
});

router.get('/anime', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase().slice(0, 80) : '';
  const genre = typeof req.query.genre === 'string' ? req.query.genre.trim() : '';
  const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
  const format = typeof req.query.format === 'string' ? req.query.format.trim() : '';
  const audio = typeof req.query.audio === 'string' ? req.query.audio.trim() : '';
  const sort = typeof req.query.sort === 'string' ? req.query.sort.trim() : 'popular';
  const includeJikan = req.query.includeJikan === 'true';
  const page = Math.max(1, Number.parseInt(String(req.query.page || '1'), 10) || 1);
  const limit = Math.min(24, Math.max(1, Number.parseInt(String(req.query.limit || '12'), 10) || 12));

  let list = [...ANIME_CATALOG];

  if (includeJikan) {
    const jikanItems = await fetchJikanAnime(q || undefined, 6);
    const existingIds = new Set(list.map((i) => i.id));
    for (const item of jikanItems) {
      if (!existingIds.has(item.id)) list.push(item);
    }
  }

  if (q) {
    list = list.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.altTitle.toLowerCase().includes(q) ||
        a.genres.some((g) => g.toLowerCase().includes(q)) ||
        a.studio.toLowerCase().includes(q)
    );
  }
  if (genre && genre !== 'All') {
    list = list.filter((a) => a.genres.some((g) => g.toLowerCase() === genre.toLowerCase()));
  }
  if (status && status !== 'All') {
    list = list.filter((a) => a.status.toLowerCase() === status.toLowerCase());
  }
  if (format && format !== 'All') {
    list = list.filter((a) => a.format.toLowerCase() === format.toLowerCase());
  }
  if (audio && audio !== 'All') {
    list = list.filter((a) => a.audioLanguages.some((l) => l.toLowerCase() === audio.toLowerCase()));
  }

  switch (sort) {
    case 'newest':
      list.sort((a, b) => b.releaseYear - a.releaseYear || b.rating - a.rating);
      break;
    case 'rating':
      list.sort((a, b) => b.rating - a.rating);
      break;
    case 'alphabetical':
      list.sort((a, b) => a.title.localeCompare(b.title));
      break;
    case 'popular':
    default:
      list.sort((a, b) => b.popularity - a.popularity);
      break;
  }

  const total = list.length;
  const start = (page - 1) * limit;
  const items = list.slice(start, start + limit);

  res.json({
    items,
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
});

router.get('/anime/:id', (req, res) => {
  const id = String(req.params.id || '').slice(0, 128);
  const anime = ANIME_CATALOG.find((a) => a.id === id);
  if (!anime) {
    res.status(404).json({ error: 'Anime title not found in licensed catalog.' });
    return;
  }

  const similar = ANIME_CATALOG.filter(
    (other) => other.id !== anime.id && other.genres.some((g) => anime.genres.includes(g))
  ).slice(0, 4);

  res.json({ anime, similar });
});

router.get('/anime/:id/episodes/:ep/subtitles/:lang.vtt', (req, res) => {
  const id = String(req.params.id || '').slice(0, 128);
  const epNum = Math.max(1, Number.parseInt(String(req.params.ep || '1'), 10) || 1);
  const langParam = req.params.lang === 'hi' ? 'hi' : 'en';
  const anime = ANIME_CATALOG.find((a) => a.id === id);
  const title = anime ? anime.title : 'ANIMEVERSE Simulcast';

  res.setHeader('Content-Type', 'text/vtt; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(generateEpisodeVtt(title, epNum, langParam));
});

router.get('/manga', (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase().slice(0, 80) : '';
  const genre = typeof req.query.genre === 'string' ? req.query.genre.trim() : '';
  const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
  const lang = typeof req.query.lang === 'string' ? req.query.lang.trim() : '';
  const sort = typeof req.query.sort === 'string' ? req.query.sort.trim() : 'popular';

  let list = [...MANGA_CATALOG];
  if (q) {
    list = list.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.author.toLowerCase().includes(q) ||
        m.genres.some((g) => g.toLowerCase().includes(q))
    );
  }
  if (genre && genre !== 'All') {
    list = list.filter((m) => m.genres.some((g) => g.toLowerCase() === genre.toLowerCase()));
  }
  if (status && status !== 'All') {
    list = list.filter((m) => m.status.toLowerCase() === status.toLowerCase());
  }
  if (lang && lang !== 'All') {
    list = list.filter((m) => m.languages.some((l) => l.toLowerCase() === lang.toLowerCase()));
  }

  if (sort === 'updated') {
    list.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  } else if (sort === 'alphabetical') {
    list.sort((a, b) => a.title.localeCompare(b.title));
  } else {
    list.sort((a, b) => b.popularity - a.popularity);
  }

  res.json({ items: list, total: list.length });
});

router.get('/manga/:id', (req, res) => {
  const id = String(req.params.id || '').slice(0, 128);
  const manga = MANGA_CATALOG.find((m) => m.id === id);
  if (!manga) {
    res.status(404).json({ error: 'Manga series not found in licensed catalog.' });
    return;
  }
  const similar = MANGA_CATALOG.filter(
    (other) => other.id !== manga.id && other.genres.some((g) => manga.genres.includes(g))
  ).slice(0, 4);
  res.json({ manga, similar });
});

router.get('/manga/:id/chapters/:chapter', (req, res) => {
  const id = String(req.params.id || '').slice(0, 128);
  const chapterNum = Math.max(1, Number.parseInt(String(req.params.chapter || '1'), 10) || 1);
  const requestedLang = req.query.lang === 'Hindi' ? 'Hindi' : 'English';

  const manga = MANGA_CATALOG.find((m) => m.id === id);
  if (!manga) {
    res.status(404).json({ error: 'Manga series not found.' });
    return;
  }

  const chapter = manga.chapters.find((c) => c.chapterNumber === chapterNum);
  if (!chapter) {
    res.status(404).json({ error: 'Chapter not found.' });
    return;
  }

  const activeLanguage: MangaLanguage = chapter.languages.includes(requestedLang)
    ? requestedLang
    : chapter.languages[0];
  const pages = chapter.pagesByLanguage[activeLanguage] || [];

  const prevChapter =
    manga.chapters.find((c) => c.chapterNumber === chapterNum - 1)?.chapterNumber ?? null;
  const nextChapter =
    manga.chapters.find((c) => c.chapterNumber === chapterNum + 1)?.chapterNumber ?? null;

  res.json({
    manga: {
      id: manga.id,
      title: manga.title,
      author: manga.author,
      publisher: manga.publisher,
      coverImage: manga.coverImage,
      languages: manga.languages,
    },
    chapter: {
      chapterNumber: chapter.chapterNumber,
      title: chapter.title,
      publishedAt: chapter.publishedAt,
      availableLanguages: chapter.languages,
      activeLanguage,
      pages,
    },
    navigation: {
      prevChapter,
      nextChapter,
      allChapters: manga.chapters.map((c) => ({
        chapterNumber: c.chapterNumber,
        title: c.title,
      })),
    },
  });
});

// Dedicated Daily Release Schedule Endpoints
router.get('/schedule', (req, res) => {
  const mediaType = typeof req.query.type === 'string' ? req.query.type.toLowerCase() : 'all';
  const payload = buildSchedulePayload(mediaType);
  const dayFilter = typeof req.query.day === 'string' ? req.query.day.toLowerCase() : '';

  if (dayFilter && DAY_ORDER.includes(dayFilter as DayOfWeek)) {
    const selectedDay = dayFilter as DayOfWeek;
    res.json({
      serverTimeIso: payload.serverTimeIso,
      today: payload.today,
      selectedDay,
      releases: payload.days[selectedDay],
      upNext: payload.upNext,
    });
    return;
  }

  res.json(payload);
});

router.get('/schedule/:day', (req, res) => {
  const rawDay = String(req.params.day || '').toLowerCase();
  const mediaType = typeof req.query.type === 'string' ? req.query.type.toLowerCase() : 'all';
  const payload = buildSchedulePayload(mediaType);
  const targetDay: DayOfWeek =
    rawDay === 'today'
      ? payload.today
      : DAY_ORDER.includes(rawDay as DayOfWeek)
        ? (rawDay as DayOfWeek)
        : payload.today;

  res.json({
    serverTimeIso: payload.serverTimeIso,
    today: payload.today,
    selectedDay: targetDay,
    releases: payload.days[targetDay],
    upNext: payload.upNext,
  });
});

router.get('/search', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase().slice(0, 80) : '';
  const includeJikan = req.query.includeJikan === 'true';

  if (!q) {
    res.json({
      anime: [],
      movies: [],
      manga: [],
      genres: [],
      jikan: [],
      popularSearches: [
        'Astral Blade',
        'Eclipse Chronicles',
        'Hindi Dub',
        'Kurogane',
        'Velvet Labyrinth',
        'Isekai',
      ],
    });
    return;
  }

  const animeMatches = ANIME_CATALOG.filter(
    (a) =>
      a.format === 'TV' &&
      (a.title.toLowerCase().includes(q) ||
        a.altTitle.toLowerCase().includes(q) ||
        a.genres.some((g) => g.toLowerCase().includes(q)) ||
        a.audioLanguages.some((l) => l.toLowerCase().includes(q)))
  );
  const movieMatches = ANIME_CATALOG.filter(
    (a) =>
      a.format === 'Movie' &&
      (a.title.toLowerCase().includes(q) ||
        a.altTitle.toLowerCase().includes(q) ||
        a.genres.some((g) => g.toLowerCase().includes(q)))
  );
  const mangaMatches = MANGA_CATALOG.filter(
    (m) =>
      m.title.toLowerCase().includes(q) ||
      m.author.toLowerCase().includes(q) ||
      m.genres.some((g) => g.toLowerCase().includes(q)) ||
      m.languages.some((l) => l.toLowerCase().includes(q))
  );
  const genreMatches = GENRES.filter((g) => g.toLowerCase().includes(q));
  const jikanMatches = includeJikan ? await fetchJikanAnime(q, 5) : [];

  res.json({
    anime: animeMatches,
    movies: movieMatches,
    manga: mangaMatches,
    genres: genreMatches,
    jikan: jikanMatches,
    popularSearches: [
      'Astral Blade',
      'Eclipse Chronicles',
      'Hindi Dub',
      'Kurogane',
      'Velvet Labyrinth',
    ],
  });
});

router.get('/seasonal', async (req, res) => {
  const validSeasons: AnimeSeason[] = ['WINTER', 'SPRING', 'SUMMER', 'FALL'];
  const rawSeason = String(req.query.season || '').toUpperCase();
  const nowMonth = new Date().getUTCMonth() + 1;
  const defaultSeason: AnimeSeason =
    nowMonth <= 3 ? 'WINTER' : nowMonth <= 6 ? 'SPRING' : nowMonth <= 9 ? 'SUMMER' : 'FALL';
  const season: AnimeSeason = validSeasons.includes(rawSeason as AnimeSeason)
    ? (rawSeason as AnimeSeason)
    : defaultSeason;
  const year = Number.parseInt(String(req.query.year || new Date().getUTCFullYear()), 10) || 2026;
  const hindiOnly = req.query.hindiOnly === 'true';
  const genre = typeof req.query.genre === 'string' ? req.query.genre.trim() : '';
  const studio = typeof req.query.studio === 'string' ? req.query.studio.trim() : '';

  const { items, liveSource } = await fetchSeasonalAnime(season, year, 18);
  let filtered = items;
  if (hindiOnly) {
    filtered = filtered.filter((a) => a.hasHindiDub);
  }
  if (genre && genre !== 'All') {
    filtered = filtered.filter((a) =>
      a.genres.some((g) => g.toLowerCase() === genre.toLowerCase())
    );
  }
  if (studio && studio !== 'All') {
    filtered = filtered.filter((a) => a.studio.toLowerCase() === studio.toLowerCase());
  }

  const studios = Array.from(new Set(items.map((i) => i.studio))).sort();
  res.json({
    season,
    year,
    liveSource,
    total: filtered.length,
    studios,
    items: filtered,
  });
});

router.get('/stats', (_req, res) => {
  const totalEpisodes = ANIME_CATALOG.reduce((sum, a) => sum + a.episodes.length, 0);
  const totalChapters = MANGA_CATALOG.reduce((sum, m) => sum + m.chapters.length, 0);
  res.json({
    totalAnime: ANIME_CATALOG.length,
    totalEpisodes,
    totalManga: MANGA_CATALOG.length,
    totalChapters,
    totalScheduledDrops: WEEKLY_SCHEDULE_BLUEPRINT.length,
    totalGenres: GENRES.length,
    licensedProviders: [
      'Crunchyroll',
      'Muse Asia',
      'Ani-One Asia',
      'MANGA Plus by SHUEISHA',
      'VIZ Media',
      'Kodansha K MANGA',
      'Yen Press',
    ],
  });
});

export default router;
