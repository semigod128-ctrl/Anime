import type {
  AnimeItem,
  AudioLanguage,
  DayOfWeek,
  Episode,
  MangaChapter,
  MangaItem,
  MangaLanguage,
  MangaPageContent,
  SubtitleLanguage,
} from '../../types/media.ts';

// Local high-fidelity generated artwork paths (root-relative URLs served by Vite/Express)
export const ARTWORK = {
  astralBladeBanner: '/src/assets/images/hero_astral_blade_1797269121630.jpg',
  eclipseBanner: '/src/assets/images/hero_eclipse_chronicles_1797269122286.jpg',
  cyberRoninPoster: '/src/assets/images/poster_cyber_ronin_1797269121398.jpg',
  starlightPoster: '/src/assets/images/poster_starlight_academy_1797269122891.jpg',
  kuroganeCover: '/src/assets/images/manga_cover_kurogane_1797269123707.jpg',
  velvetCover: '/src/assets/images/manga_cover_velvet_labyrinth_1797269125088.jpg',
} as const;

// Legally authorized Creative Commons / Open License demo streams (Mux HLS & Blender Open Movies)
const OPEN_STREAMS = {
  hlsAdaptive: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
  hlsApple: 'https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8',
  sintelMp4: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
  tearsOfSteelMp4: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
  bigBuckBunnyMp4: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
  elephantsDreamMp4: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
} as const;

export const GENRES = [
  'Action',
  'Adventure',
  'Romance',
  'Comedy',
  'Fantasy',
  'Isekai',
  'Mystery',
  'Thriller',
  'Sports',
  'Slice of Life',
] as const;

function buildEpisodes(
  animeId: string,
  titles: string[],
  provider: string,
  thumbnail: string,
  audioLanguages: AudioLanguage[],
  subtitleLanguages: SubtitleLanguage[],
  primaryMp4: string,
  useHls = true
): Episode[] {
  const now = Date.now();
  return titles.map((epTitle, idx) => {
    const epNum = idx + 1;
    const daysAgo = (titles.length - epNum) * 7;
    const airedAt = new Date(now - daysAgo * 86400_000).toISOString();

    const videoSources = audioLanguages.map((lang, langIdx) => ({
      language: lang,
      hlsUrl: useHls && langIdx === 0 ? OPEN_STREAMS.hlsAdaptive : undefined,
      mp4Url:
        lang === 'Hindi'
          ? OPEN_STREAMS.sintelMp4
          : lang === 'English'
            ? OPEN_STREAMS.tearsOfSteelMp4
            : primaryMp4,
      qualities: useHls && langIdx === 0 ? ['Auto', '1080p', '720p', '480p'] : ['1080p', '720p'],
      provider,
      licenseNote: `Authorized open-license demo stream (${lang} track preview via ${provider})`,
    }));

    const subtitles = subtitleLanguages.map((lang) => ({
      language: lang,
      langCode: (lang === 'Hindi' ? 'hi' : 'en') as 'en' | 'hi',
      vttUrl: `/api/anime/${animeId}/episodes/${epNum}/subtitles/${lang === 'Hindi' ? 'hi' : 'en'}.vtt`,
    }));

    return {
      id: `${animeId}-ep-${epNum}`,
      episodeNumber: epNum,
      title: epTitle,
      synopsis: `Episode ${epNum} of the licensed broadcast: "${epTitle}". Witness the turning point as alliances shift under the midnight sky.`,
      durationSeconds: 1420 + (epNum % 3) * 45,
      airedAt,
      thumbnail,
      videoSources,
      subtitles,
    };
  });
}

export const ANIME_CATALOG: AnimeItem[] = [
  {
    id: 'astral-blade-tokyo',
    title: 'Astral Blade: Nocturne of Neo-Tokyo',
    altTitle: '星刃ノクターン・ネオ東京',
    synopsis:
      'In a rain-drenched Neo-Tokyo where forgotten shrine guardians defend the border between memory and spectral rift, exiled swordsman Ren Kisaragi awakens an astral katana capable of severing corrupted timelines.',
    genres: ['Action', 'Fantasy', 'Thriller'],
    releaseYear: 2026,
    studio: 'Studio Tsukikage',
    rating: 9.2,
    status: 'Ongoing',
    format: 'TV',
    totalEpisodes: 12,
    popularity: 99,
    coverImage: ARTWORK.cyberRoninPoster,
    bannerImage: ARTWORK.astralBladeBanner,
    licensedProvider: 'Crunchyroll · Muse Asia',
    audioLanguages: ['Japanese', 'English', 'Hindi'],
    subtitleLanguages: ['English', 'Hindi'],
    featured: true,
    latestEpisodeUpdatedAt: new Date(Date.now() - 3 * 3600_000).toISOString(),
    episodes: buildEpisodes(
      'astral-blade-tokyo',
      [
        'Rain Over the Torii Gate',
        'Shards of the Seventh Ward',
        'The Silver Oath',
        'Midnight Crossing at Shibuya',
        'Echoes in Violet Glass',
        'Blade of the Silent Shrine',
      ],
      'Crunchyroll Simulcast',
      ARTWORK.astralBladeBanner,
      ['Japanese', 'English', 'Hindi'],
      ['English', 'Hindi'],
      OPEN_STREAMS.tearsOfSteelMp4,
      true
    ),
  },
  {
    id: 'eclipse-chronicles',
    title: 'Eclipse Chronicles: Citadel of Clouds',
    altTitle: 'エクリプス戦記・雲上の城塞',
    synopsis:
      'Summoned to the drifting sky-realm of Aethelgard, apprentice cartographer Kaito and a legendary silver spirit wolf race to mend six collapsing ley-crystals before the sky archipelago plunges into the twilight sea.',
    genres: ['Adventure', 'Fantasy', 'Isekai'],
    releaseYear: 2026,
    studio: 'Aether Works',
    rating: 9.0,
    status: 'Ongoing',
    format: 'TV',
    totalEpisodes: 24,
    popularity: 96,
    coverImage: ARTWORK.eclipseBanner,
    bannerImage: ARTWORK.eclipseBanner,
    licensedProvider: 'Ani-One Asia · Crunchyroll',
    audioLanguages: ['Japanese', 'English', 'Hindi'],
    subtitleLanguages: ['English', 'Hindi'],
    featured: true,
    latestEpisodeUpdatedAt: new Date(Date.now() - 9 * 3600_000).toISOString(),
    episodes: buildEpisodes(
      'eclipse-chronicles',
      [
        'Where the Clouds Break',
        'The White Wolf of Aethelgard',
        'Runes of the Sunken Spire',
        'Caravan Across the Wind Sea',
        'Crown of Sapphire Dust',
      ],
      'Ani-One Asia',
      ARTWORK.eclipseBanner,
      ['Japanese', 'English', 'Hindi'],
      ['English', 'Hindi'],
      OPEN_STREAMS.sintelMp4,
      true
    ),
  },
  {
    id: 'starlight-observatory',
    title: 'Before the Comet Fades',
    altTitle: '彗星が消える前に',
    synopsis:
      'During the final summer before their coastal observatory closes, two high school stargazers discover a notebook containing sketches of a comet that only appears once every century—and a promise left across decades.',
    genres: ['Romance', 'Slice of Life', 'Mystery'],
    releaseYear: 2025,
    studio: 'CoMix Horizon',
    rating: 9.4,
    status: 'Completed',
    format: 'Movie',
    totalEpisodes: 1,
    popularity: 94,
    coverImage: ARTWORK.starlightPoster,
    bannerImage: ARTWORK.starlightPoster,
    licensedProvider: 'Crunchyroll Theatrical',
    audioLanguages: ['Japanese', 'English', 'Hindi'],
    subtitleLanguages: ['English', 'Hindi'],
    featured: true,
    latestEpisodeUpdatedAt: new Date(Date.now() - 26 * 3600_000).toISOString(),
    episodes: buildEpisodes(
      'starlight-observatory',
      ['Feature Film — Before the Comet Fades (Director Cut)'],
      'Crunchyroll Theatrical',
      ARTWORK.starlightPoster,
      ['Japanese', 'English', 'Hindi'],
      ['English', 'Hindi'],
      OPEN_STREAMS.bigBuckBunnyMp4,
      true
    ),
  },
  {
    id: 'neon-ronin-zero',
    title: 'Cyber Ronin: Zero Protocol',
    altTitle: 'サイバー浪人ゼロ',
    synopsis:
      'In District 9, rogue security auditor Kenji uncovers an illicit neural syndicate manipulating citywide memories. Armed with a cold-forged photon katana, he takes on corporate enforcers across rain-soaked skybridges.',
    genres: ['Action', 'Thriller', 'Mystery'],
    releaseYear: 2026,
    studio: 'Triggerline Pictures',
    rating: 8.8,
    status: 'Ongoing',
    format: 'TV',
    totalEpisodes: 13,
    popularity: 91,
    coverImage: ARTWORK.cyberRoninPoster,
    bannerImage: ARTWORK.astralBladeBanner,
    licensedProvider: 'Muse Asia',
    audioLanguages: ['Japanese', 'English'],
    subtitleLanguages: ['English', 'Hindi'],
    latestEpisodeUpdatedAt: new Date(Date.now() - 14 * 3600_000).toISOString(),
    episodes: buildEpisodes(
      'neon-ronin-zero',
      [
        'Protocol Breach',
        'Glass Bridge Rendezvous',
        'Phantom Signal in Sector 4',
        'Countermeasure Blue',
      ],
      'Muse Asia',
      ARTWORK.cyberRoninPoster,
      ['Japanese', 'English'],
      ['English', 'Hindi'],
      OPEN_STREAMS.tearsOfSteelMp4,
      true
    ),
  },
  {
    id: 'kurogane-fist-anime',
    title: 'Kurogane: Thunder Fist Chronicles',
    altTitle: '黒鉄の雷拳',
    synopsis:
      'Born without noble martial lineage, street brawler Haru masters forbidden ink-lightning techniques to challenge the Twelve Grand Dojos in the national tournament.',
    genres: ['Action', 'Sports', 'Comedy'],
    releaseYear: 2025,
    studio: 'Kurokaze Animation',
    rating: 8.7,
    status: 'Completed',
    format: 'TV',
    totalEpisodes: 12,
    popularity: 88,
    coverImage: ARTWORK.kuroganeCover,
    bannerImage: ARTWORK.astralBladeBanner,
    licensedProvider: 'Ani-One Asia',
    audioLanguages: ['Japanese', 'Hindi'],
    subtitleLanguages: ['English', 'Hindi'],
    latestEpisodeUpdatedAt: new Date(Date.now() - 48 * 3600_000).toISOString(),
    episodes: buildEpisodes(
      'kurogane-fist-anime',
      [
        'The Striker Without a Crest',
        'Dojo of the Iron Bell',
        'Lightning in the Ring',
        'Final Round: Black Thunder',
      ],
      'Ani-One Asia',
      ARTWORK.kuroganeCover,
      ['Japanese', 'Hindi'],
      ['English', 'Hindi'],
      OPEN_STREAMS.elephantsDreamMp4,
      false
    ),
  },
  {
    id: 'velvet-archive-movie',
    title: 'The Velvet Labyrinth: Alchemist of Books',
    altTitle: 'ビロード迷宮の錬金術師',
    synopsis:
      'Inside an infinite spiral library where unread stories turn into glowing moths, apprentice archivist Noel must recover a stolen grimoire before sunrise erases the city from history.',
    genres: ['Fantasy', 'Mystery', 'Adventure'],
    releaseYear: 2026,
    studio: 'Lantern Studio',
    rating: 8.9,
    status: 'Completed',
    format: 'Movie',
    totalEpisodes: 1,
    popularity: 85,
    coverImage: ARTWORK.velvetCover,
    bannerImage: ARTWORK.eclipseBanner,
    licensedProvider: 'Crunchyroll',
    audioLanguages: ['Japanese', 'English'],
    subtitleLanguages: ['English'],
    latestEpisodeUpdatedAt: new Date(Date.now() - 72 * 3600_000).toISOString(),
    episodes: buildEpisodes(
      'velvet-archive-movie',
      ['Theatrical Feature — The Velvet Labyrinth'],
      'Crunchyroll',
      ARTWORK.velvetCover,
      ['Japanese', 'English'],
      ['English'],
      OPEN_STREAMS.sintelMp4,
      true
    ),
  },
  {
    id: 'court-breakers',
    title: 'Court Breakers: Tokyo High Five',
    altTitle: 'コートブレイカーズ',
    synopsis:
      'A disbanded streetball trio reunites at a struggling Yokohama public school, blending sharp comedy and relentless athletic grit on their road to the Inter-High finals.',
    genres: ['Sports', 'Comedy', 'Slice of Life'],
    releaseYear: 2025,
    studio: 'Pulse Frame',
    rating: 8.5,
    status: 'Ongoing',
    format: 'TV',
    totalEpisodes: 24,
    popularity: 82,
    coverImage: ARTWORK.starlightPoster,
    bannerImage: ARTWORK.eclipseBanner,
    licensedProvider: 'Muse Asia',
    audioLanguages: ['Japanese'],
    subtitleLanguages: ['English', 'Hindi'],
    latestEpisodeUpdatedAt: new Date(Date.now() - 30 * 3600_000).toISOString(),
    episodes: buildEpisodes(
      'court-breakers',
      ['Tip-Off at Dusk', 'Full-Court Press', 'The Six-Second Play'],
      'Muse Asia',
      ARTWORK.starlightPoster,
      ['Japanese'],
      ['English', 'Hindi'],
      OPEN_STREAMS.bigBuckBunnyMp4,
      false
    ),
  },
  {
    id: 'otherworld-tea-house',
    title: 'Chronicles of the Moonlit Tea House',
    altTitle: '月光茶房の異世界日誌',
    synopsis:
      'Transported to a peaceful border town between dragon valleys and elf markets, former Kyoto barista Aoi opens a late-night tea house where weary heroes trade tales over matcha and spiced chai.',
    genres: ['Isekai', 'Slice of Life', 'Comedy', 'Fantasy'],
    releaseYear: 2026,
    studio: 'Komorebi Films',
    rating: 8.6,
    status: 'Ongoing',
    format: 'TV',
    totalEpisodes: 12,
    popularity: 84,
    coverImage: ARTWORK.velvetCover,
    bannerImage: ARTWORK.eclipseBanner,
    licensedProvider: 'Crunchyroll',
    audioLanguages: ['Japanese', 'English', 'Hindi'],
    subtitleLanguages: ['English', 'Hindi'],
    latestEpisodeUpdatedAt: new Date(Date.now() - 5 * 3600_000).toISOString(),
    episodes: buildEpisodes(
      'otherworld-tea-house',
      ['First Brew Under Twin Moons', 'The Dragon Who Preferred Darjeeling', 'Lantern Festival Menu'],
      'Crunchyroll',
      ARTWORK.velvetCover,
      ['Japanese', 'English', 'Hindi'],
      ['English', 'Hindi'],
      OPEN_STREAMS.sintelMp4,
      true
    ),
  },
];

function createLocalizedPages(
  mangaTitle: string,
  chapterNum: number,
  chapterTitle: string,
  coverRef: string,
  includeHindi: boolean
): Partial<Record<MangaLanguage, MangaPageContent[]>> {
  const englishPages: MangaPageContent[] = [
    {
      pageNumber: 1,
      sceneTitle: `${mangaTitle} — Ch. ${chapterNum}: ${chapterTitle}`,
      artVariant: 'cover-crop',
      coverRef,
      panels: [
        {
          id: 'p1-1',
          caption: `CHAPTER ${chapterNum} · OFFICIAL SIMULPUB EDITION`,
          dialogue: 'The signal flickered twice before the skyline went quiet.',
          sfx: 'ZZZ-KRAK!',
          mood: 'dramatic',
        },
        {
          id: 'p1-2',
          speaker: 'PROTAGONIST',
          dialogue: 'Stay behind the chalk line. Once the seal breaks, nobody leaves until dawn.',
          mood: 'action',
        },
      ],
    },
    {
      pageNumber: 2,
      sceneTitle: 'Clash in the Rain',
      artVariant: 'ink-slash',
      coverRef,
      panels: [
        {
          id: 'p2-1',
          speaker: 'RIVAL',
          dialogue: 'You still cling to that broken oath? Even after everything the council buried?',
          sfx: 'SHING!!',
          mood: 'action',
        },
        {
          id: 'p2-2',
          speaker: 'PROTAGONIST',
          dialogue: 'An oath does not expire just because the witnesses forgot.',
          sfx: 'DOOOM!',
          mood: 'action',
        },
        {
          id: 'p2-3',
          caption: 'A single arc of silver ink splits the storm clouds overhead.',
          dialogue: 'Second Form — Eclipse Meridian!',
          mood: 'dramatic',
        },
      ],
    },
    {
      pageNumber: 3,
      sceneTitle: 'Hidden Truth',
      artVariant: 'lantern-hall',
      coverRef,
      panels: [
        {
          id: 'p3-1',
          speaker: 'ARCHIVIST',
          dialogue: 'Look closely at the brass engraving. The map was never pointing to a fortress.',
          mood: 'mystery',
        },
        {
          id: 'p3-2',
          speaker: 'PROTAGONIST',
          dialogue: 'It is a schedule... every seven nights, the gate opens at 23:00 sharp.',
          mood: 'mystery',
        },
      ],
    },
    {
      pageNumber: 4,
      sceneTitle: 'To Be Continued',
      artVariant: 'duel-spread',
      coverRef,
      panels: [
        {
          id: 'p4-1',
          caption: 'HIGH ABOVE THE SILENT WARD',
          dialogue: 'Then we meet them at the summit before the next bell tolls.',
          sfx: 'WHOOOSH...',
          mood: 'calm',
        },
        {
          id: 'p4-2',
          caption: `END OF CHAPTER ${chapterNum} — NEXT SIMULPUB CHAPTER ARRIVES NEXT WEEK`,
          dialogue: 'Thank you for reading the legally licensed ANIMEVERSE simulpub release.',
          mood: 'calm',
        },
      ],
    },
  ];

  const result: Partial<Record<MangaLanguage, MangaPageContent[]>> = {
    English: englishPages,
  };

  if (includeHindi) {
    result.Hindi = [
      {
        pageNumber: 1,
        sceneTitle: `${mangaTitle} — अध्याय ${chapterNum}: ${chapterTitle}`,
        artVariant: 'cover-crop',
        coverRef,
        panels: [
          {
            id: 'hp1-1',
            caption: `अध्याय ${chapterNum} · आधिकारिक हिंदी संस्करण`,
            dialogue: 'आसमान शांत होने से ठीक पहले वह संकेत दो बार चमका।',
            sfx: 'कड़क!!',
            mood: 'dramatic',
          },
          {
            id: 'hp1-2',
            speaker: 'नायक',
            dialogue: 'इस रेखा के पीछे रहना। एक बार मुहर टूट गई, तो सुबह तक कोई बाहर नहीं जा पाएगा।',
            mood: 'action',
          },
        ],
      },
      {
        pageNumber: 2,
        sceneTitle: 'बारिश में टकराव',
        artVariant: 'ink-slash',
        coverRef,
        panels: [
          {
            id: 'hp2-1',
            speaker: 'प्रतिद्वंद्वी',
            dialogue: 'तुम अब भी उस पुराने वचन से चिपके हुए हो? सब कुछ खो देने के बाद भी?',
            sfx: 'झनन!!',
            mood: 'action',
          },
          {
            id: 'hp2-2',
            speaker: 'नायक',
            dialogue: 'वचन तब खत्म नहीं होता जब दुनिया उसे भूल जाए।',
            sfx: 'धमाका!',
            mood: 'action',
          },
          {
            id: 'hp2-3',
            caption: 'बिजली की एक तेज़ लकीर काले बादलों को चीर देती है।',
            dialogue: 'द्वितीय रूप — ग्रहण चक्र!',
            mood: 'dramatic',
          },
        ],
      },
      {
        pageNumber: 3,
        sceneTitle: 'छिपा हुआ रहस्य',
        artVariant: 'lantern-hall',
        coverRef,
        panels: [
          {
            id: 'hp3-1',
            speaker: 'संरक्षक',
            dialogue: 'इस पीतल की नक्काशी को ध्यान से देखो। यह नक्शा किसी किले का नहीं है।',
            mood: 'mystery',
          },
          {
            id: 'hp3-2',
            speaker: 'नायक',
            dialogue: 'यह एक समय-सारिणी है... हर सातवीं रात को ठीक ग्यारह बजे द्वार खुलता है।',
            mood: 'mystery',
          },
        ],
      },
      {
        pageNumber: 4,
        sceneTitle: 'क्रमशः जारी',
        artVariant: 'duel-spread',
        coverRef,
        panels: [
          {
            id: 'hp4-1',
            caption: 'शांत नगर के शिखर पर',
            dialogue: 'तो अगली घंटी बजने से पहले हम उनसे शिखर पर मिलेंगे।',
            sfx: 'सरसराहट...',
            mood: 'calm',
          },
          {
            id: 'hp4-2',
            caption: `अध्याय ${chapterNum} समाप्त — अगला अध्याय अगले सप्ताह प्रकाशित होगा`,
            dialogue: 'आधिकारिक ANIMEVERSE हिंदी मंगा पढ़ने के लिए धन्यवाद।',
            mood: 'calm',
          },
        ],
      },
    ];
  }

  return result;
}

function buildChapters(
  mangaTitle: string,
  titles: string[],
  coverRef: string,
  languages: MangaLanguage[]
): MangaChapter[] {
  const includeHindi = languages.includes('Hindi');
  const now = Date.now();
  return titles.map((t, idx) => {
    const chNum = idx + 1;
    const daysAgo = (titles.length - chNum) * 7;
    return {
      chapterNumber: chNum,
      title: t,
      publishedAt: new Date(now - daysAgo * 86400_000).toISOString(),
      languages,
      pagesByLanguage: createLocalizedPages(mangaTitle, chNum, t, coverRef, includeHindi),
    };
  });
}

export const MANGA_CATALOG: MangaItem[] = [
  {
    id: 'kurogane-thunder-fist',
    title: 'Kurogane: Thunder Fist',
    altTitle: '黒鉄の雷拳',
    author: 'Kenji Takahashi',
    artist: 'Renji Sato',
    description:
      'High-voltage shonen martial arts saga following street fighter Haru as he masters black-ink lightning strikes against the Twelve Grand Dojos of Neo-Osaka.',
    genres: ['Action', 'Adventure', 'Sports'],
    status: 'Ongoing',
    rating: 9.3,
    popularity: 98,
    latestChapter: 4,
    updatedAt: new Date(Date.now() - 4 * 3600_000).toISOString(),
    coverImage: ARTWORK.kuroganeCover,
    publisher: 'MANGA Plus by SHUEISHA (Simulpub)',
    languages: ['English', 'Hindi'],
    featured: true,
    chapters: buildChapters(
      'Kurogane: Thunder Fist',
      ['Black Ink Awakening', 'The Iron Bell Trial', 'Spark of the Seventh Dojo', 'Thunder Over Osaka'],
      ARTWORK.kuroganeCover,
      ['English', 'Hindi']
    ),
  },
  {
    id: 'velvet-labyrinth',
    title: 'The Velvet Labyrinth',
    altTitle: 'ビロード迷宮',
    author: 'Mina Fujimoto',
    artist: 'Mina Fujimoto',
    description:
      'Inside a towering, impossible spiral library illuminated by silver moths, young lantern-keeper Noel deciphers living manuscripts that reshape the kingdoms outside.',
    genres: ['Fantasy', 'Mystery', 'Thriller'],
    status: 'Ongoing',
    rating: 9.1,
    popularity: 95,
    latestChapter: 4,
    updatedAt: new Date(Date.now() - 12 * 3600_000).toISOString(),
    coverImage: ARTWORK.velvetCover,
    publisher: 'Kodansha K MANGA',
    languages: ['English', 'Hindi'],
    featured: true,
    chapters: buildChapters(
      'The Velvet Labyrinth',
      ['The Brass Lantern', 'Staircase of Unwritten Names', 'Moths of the Lower Vault', 'Index of Eclipse'],
      ARTWORK.velvetCover,
      ['English', 'Hindi']
    ),
  },
  {
    id: 'astral-blade-manga',
    title: 'Astral Blade: Zero Shrine',
    altTitle: '星刃・零社',
    author: 'Daiki Mori',
    artist: 'Hana Kobayashi',
    description:
      'The official manga prequel to Astral Blade: Nocturne of Neo-Tokyo, chronicling the night the first spectral rift fractured the Shibuya sky.',
    genres: ['Action', 'Fantasy', 'Thriller'],
    status: 'Ongoing',
    rating: 8.9,
    popularity: 92,
    latestChapter: 3,
    updatedAt: new Date(Date.now() - 20 * 3600_000).toISOString(),
    coverImage: ARTWORK.cyberRoninPoster,
    publisher: 'VIZ Media · Shonen Jump',
    languages: ['English', 'Hindi'],
    featured: true,
    chapters: buildChapters(
      'Astral Blade: Zero Shrine',
      ['Before the Rain Fell', 'The Seventh Torii', 'Violet Blade Awakened'],
      ARTWORK.cyberRoninPoster,
      ['English', 'Hindi']
    ),
  },
  {
    id: 'comet-sketchbook',
    title: 'Comet Sketchbook',
    altTitle: '彗星スケッチブック',
    author: 'Yuki Nishimura',
    artist: 'Yuki Nishimura',
    description:
      'A tender coming-of-age romance set on a seaside hillside where two students trade twilight star charts and handwritten margins across a single unforgettable summer.',
    genres: ['Romance', 'Slice of Life', 'Comedy'],
    status: 'Completed',
    rating: 9.0,
    popularity: 89,
    latestChapter: 3,
    updatedAt: new Date(Date.now() - 36 * 3600_000).toISOString(),
    coverImage: ARTWORK.starlightPoster,
    publisher: 'MANGA Plus by SHUEISHA',
    languages: ['English'],
    chapters: buildChapters(
      'Comet Sketchbook',
      ['Observatory Key', 'Petals at Low Tide', 'Two Lines Across the Sky'],
      ARTWORK.starlightPoster,
      ['English']
    ),
  },
  {
    id: 'aethelgard-wolf',
    title: 'Eclipse Chronicles: White Wolf Arc',
    altTitle: 'エクリプス戦記・白狼編',
    author: 'Sora Himura',
    artist: 'Takuji Aoki',
    description:
      'Follow the sky-cartographer Kaito and his spirit guardian across floating marble citadels in the serialized fantasy manga adaptation.',
    genres: ['Adventure', 'Isekai', 'Fantasy'],
    status: 'Ongoing',
    rating: 8.8,
    popularity: 87,
    latestChapter: 3,
    updatedAt: new Date(Date.now() - 50 * 3600_000).toISOString(),
    coverImage: ARTWORK.eclipseBanner,
    publisher: 'Yen Press',
    languages: ['English', 'Hindi'],
    chapters: buildChapters(
      'Eclipse Chronicles: White Wolf Arc',
      ['Citadel Beyond the Horizon', 'Oath of the Azure Staff', 'Storm Above the Wind Sea'],
      ARTWORK.eclipseBanner,
      ['English', 'Hindi']
    ),
  },
];

export interface RawScheduleEntry {
  id: string;
  mediaType: 'anime' | 'manga';
  mediaId: string;
  title: string;
  altTitle: string;
  releaseNumber: number;
  releaseTitle: string;
  dayOfWeek: DayOfWeek;
  hourUtc: number;
  minuteUtc: number;
  coverImage: string;
  provider: string;
  genres: string[];
  audioLanguages?: AudioLanguage[];
  subtitleLanguages?: SubtitleLanguage[];
  mangaLanguages?: MangaLanguage[];
}

export const WEEKLY_SCHEDULE_BLUEPRINT: RawScheduleEntry[] = [
  // MONDAY
  {
    id: 'sched-mon-1',
    mediaType: 'anime',
    mediaId: 'astral-blade-tokyo',
    title: 'Astral Blade: Nocturne of Neo-Tokyo',
    altTitle: '星刃ノクターン・ネオ東京',
    releaseNumber: 7,
    releaseTitle: 'Crimson Lanterns at Shinjuku',
    dayOfWeek: 'monday',
    hourUtc: 14,
    minuteUtc: 30,
    coverImage: ARTWORK.astralBladeBanner,
    provider: 'Crunchyroll · Muse Asia',
    genres: ['Action', 'Fantasy'],
    audioLanguages: ['Japanese', 'English', 'Hindi'],
    subtitleLanguages: ['English', 'Hindi'],
  },
  {
    id: 'sched-mon-2',
    mediaType: 'manga',
    mediaId: 'kurogane-thunder-fist',
    title: 'Kurogane: Thunder Fist',
    altTitle: '黒鉄の雷拳',
    releaseNumber: 5,
    releaseTitle: 'Stance of the Obsidian Dragon',
    dayOfWeek: 'monday',
    hourUtc: 15,
    minuteUtc: 0,
    coverImage: ARTWORK.kuroganeCover,
    provider: 'MANGA Plus by SHUEISHA',
    genres: ['Action', 'Sports'],
    mangaLanguages: ['English', 'Hindi'],
  },
  {
    id: 'sched-mon-3',
    mediaType: 'anime',
    mediaId: 'otherworld-tea-house',
    title: 'Chronicles of the Moonlit Tea House',
    altTitle: '月光茶房の異世界日誌',
    releaseNumber: 4,
    releaseTitle: 'Midnight Matcha for the Wandering Knight',
    dayOfWeek: 'monday',
    hourUtc: 18,
    minuteUtc: 0,
    coverImage: ARTWORK.velvetCover,
    provider: 'Crunchyroll',
    genres: ['Isekai', 'Slice of Life'],
    audioLanguages: ['Japanese', 'English', 'Hindi'],
    subtitleLanguages: ['English', 'Hindi'],
  },
  // TUESDAY
  {
    id: 'sched-tue-1',
    mediaType: 'anime',
    mediaId: 'neon-ronin-zero',
    title: 'Cyber Ronin: Zero Protocol',
    altTitle: 'サイバー浪人ゼロ',
    releaseNumber: 5,
    releaseTitle: 'Overclocked Memory Vault',
    dayOfWeek: 'tuesday',
    hourUtc: 13,
    minuteUtc: 0,
    coverImage: ARTWORK.cyberRoninPoster,
    provider: 'Muse Asia',
    genres: ['Action', 'Thriller'],
    audioLanguages: ['Japanese', 'English'],
    subtitleLanguages: ['English', 'Hindi'],
  },
  {
    id: 'sched-tue-2',
    mediaType: 'manga',
    mediaId: 'velvet-labyrinth',
    title: 'The Velvet Labyrinth',
    altTitle: 'ビロード迷宮',
    releaseNumber: 5,
    releaseTitle: 'Chapter of the Silver Moth',
    dayOfWeek: 'tuesday',
    hourUtc: 16,
    minuteUtc: 30,
    coverImage: ARTWORK.velvetCover,
    provider: 'Kodansha K MANGA',
    genres: ['Fantasy', 'Mystery'],
    mangaLanguages: ['English', 'Hindi'],
  },
  // WEDNESDAY
  {
    id: 'sched-wed-1',
    mediaType: 'anime',
    mediaId: 'eclipse-chronicles',
    title: 'Eclipse Chronicles: Citadel of Clouds',
    altTitle: 'エクリプス戦記・雲上の城塞',
    releaseNumber: 6,
    releaseTitle: 'The Floating Observatory of Solis',
    dayOfWeek: 'wednesday',
    hourUtc: 14,
    minuteUtc: 0,
    coverImage: ARTWORK.eclipseBanner,
    provider: 'Ani-One Asia · Crunchyroll',
    genres: ['Adventure', 'Isekai'],
    audioLanguages: ['Japanese', 'English', 'Hindi'],
    subtitleLanguages: ['English', 'Hindi'],
  },
  {
    id: 'sched-wed-2',
    mediaType: 'manga',
    mediaId: 'astral-blade-manga',
    title: 'Astral Blade: Zero Shrine',
    altTitle: '星刃・零社',
    releaseNumber: 4,
    releaseTitle: 'First Echo of the Rift',
    dayOfWeek: 'wednesday',
    hourUtc: 15,
    minuteUtc: 0,
    coverImage: ARTWORK.cyberRoninPoster,
    provider: 'VIZ Media · Shonen Jump',
    genres: ['Action', 'Fantasy'],
    mangaLanguages: ['English', 'Hindi'],
  },
  // THURSDAY
  {
    id: 'sched-thu-1',
    mediaType: 'anime',
    mediaId: 'court-breakers',
    title: 'Court Breakers: Tokyo High Five',
    altTitle: 'コートブレイカーズ',
    releaseNumber: 4,
    releaseTitle: 'Buzzer Beater at Yokohama Arena',
    dayOfWeek: 'thursday',
    hourUtc: 12,
    minuteUtc: 30,
    coverImage: ARTWORK.starlightPoster,
    provider: 'Muse Asia',
    genres: ['Sports', 'Comedy'],
    audioLanguages: ['Japanese'],
    subtitleLanguages: ['English', 'Hindi'],
  },
  {
    id: 'sched-thu-2',
    mediaType: 'manga',
    mediaId: 'aethelgard-wolf',
    title: 'Eclipse Chronicles: White Wolf Arc',
    altTitle: 'エクリプス戦記・白狼編',
    releaseNumber: 4,
    releaseTitle: 'Spires of Dawn',
    dayOfWeek: 'thursday',
    hourUtc: 17,
    minuteUtc: 0,
    coverImage: ARTWORK.eclipseBanner,
    provider: 'Yen Press',
    genres: ['Adventure', 'Fantasy'],
    mangaLanguages: ['English', 'Hindi'],
  },
  // FRIDAY
  {
    id: 'sched-fri-1',
    mediaType: 'anime',
    mediaId: 'astral-blade-tokyo',
    title: 'Astral Blade: Nocturne of Neo-Tokyo (Hindi Dub Drop)',
    altTitle: '星刃ノクターン・ネオ東京',
    releaseNumber: 6,
    releaseTitle: 'Blade of the Silent Shrine — Hindi Audio Simulcast',
    dayOfWeek: 'friday',
    hourUtc: 14,
    minuteUtc: 0,
    coverImage: ARTWORK.astralBladeBanner,
    provider: 'Crunchyroll India',
    genres: ['Action', 'Fantasy'],
    audioLanguages: ['Hindi', 'English', 'Japanese'],
    subtitleLanguages: ['English', 'Hindi'],
  },
  {
    id: 'sched-fri-2',
    mediaType: 'manga',
    mediaId: 'comet-sketchbook',
    title: 'Comet Sketchbook: Epilogue Extra',
    altTitle: '彗星スケッチブック',
    releaseNumber: 4,
    releaseTitle: 'Winter Constellation Special',
    dayOfWeek: 'friday',
    hourUtc: 15,
    minuteUtc: 0,
    coverImage: ARTWORK.starlightPoster,
    provider: 'MANGA Plus by SHUEISHA',
    genres: ['Romance', 'Slice of Life'],
    mangaLanguages: ['English'],
  },
  // SATURDAY
  {
    id: 'sched-sat-1',
    mediaType: 'anime',
    mediaId: 'eclipse-chronicles',
    title: 'Eclipse Chronicles: Citadel of Clouds',
    altTitle: 'エクリプス戦記・雲上の城塞',
    releaseNumber: 7,
    releaseTitle: 'Trial of the Sky Guardians',
    dayOfWeek: 'saturday',
    hourUtc: 13,
    minuteUtc: 30,
    coverImage: ARTWORK.eclipseBanner,
    provider: 'Ani-One Asia · Crunchyroll',
    genres: ['Adventure', 'Fantasy', 'Isekai'],
    audioLanguages: ['Japanese', 'English', 'Hindi'],
    subtitleLanguages: ['English', 'Hindi'],
  },
  {
    id: 'sched-sat-2',
    mediaType: 'anime',
    mediaId: 'neon-ronin-zero',
    title: 'Cyber Ronin: Zero Protocol',
    altTitle: 'サイバー浪人ゼロ',
    releaseNumber: 6,
    releaseTitle: 'Midnight Firewall',
    dayOfWeek: 'saturday',
    hourUtc: 16,
    minuteUtc: 0,
    coverImage: ARTWORK.cyberRoninPoster,
    provider: 'Muse Asia',
    genres: ['Action', 'Thriller'],
    audioLanguages: ['Japanese', 'English'],
    subtitleLanguages: ['English', 'Hindi'],
  },
  // SUNDAY
  {
    id: 'sched-sun-1',
    mediaType: 'manga',
    mediaId: 'kurogane-thunder-fist',
    title: 'Kurogane: Thunder Fist (Weekly Simulpub)',
    altTitle: '黒鉄の雷拳',
    releaseNumber: 6,
    releaseTitle: 'Lightning Strikes Twice',
    dayOfWeek: 'sunday',
    hourUtc: 15,
    minuteUtc: 0,
    coverImage: ARTWORK.kuroganeCover,
    provider: 'MANGA Plus by SHUEISHA',
    genres: ['Action', 'Adventure'],
    mangaLanguages: ['English', 'Hindi'],
  },
  {
    id: 'sched-sun-2',
    mediaType: 'anime',
    mediaId: 'otherworld-tea-house',
    title: 'Chronicles of the Moonlit Tea House',
    altTitle: '月光茶房の異世界日誌',
    releaseNumber: 5,
    releaseTitle: 'Autumn Harvest Spiced Chai',
    dayOfWeek: 'sunday',
    hourUtc: 14,
    minuteUtc: 0,
    coverImage: ARTWORK.velvetCover,
    provider: 'Crunchyroll',
    genres: ['Isekai', 'Comedy', 'Slice of Life'],
    audioLanguages: ['Japanese', 'English', 'Hindi'],
    subtitleLanguages: ['English', 'Hindi'],
  },
  {
    id: 'sched-sun-3',
    mediaType: 'manga',
    mediaId: 'velvet-labyrinth',
    title: 'The Velvet Labyrinth',
    altTitle: 'ビロード迷宮',
    releaseNumber: 6,
    releaseTitle: 'Key to the Seventh Archive',
    dayOfWeek: 'sunday',
    hourUtc: 16,
    minuteUtc: 0,
    coverImage: ARTWORK.velvetCover,
    provider: 'Kodansha K MANGA',
    genres: ['Fantasy', 'Mystery'],
    mangaLanguages: ['English', 'Hindi'],
  },
];

export function generateEpisodeVtt(animeTitle: string, epNumber: number, lang: 'en' | 'hi'): string {
  if (lang === 'hi') {
    return [
      'WEBVTT',
      '',
      '00:00:01.000 --> 00:00:05.500',
      `${animeTitle} — एपिसोड ${epNumber} (आधिकारिक हिंदी सबटाइटल्स)`,
      '',
      '00:00:06.000 --> 00:00:11.500',
      'बारिश थमने से पहले हमें इस शिखर तक पहुँचना होगा।',
      '',
      '00:00:12.000 --> 00:00:18.000',
      'क्या तुम्हें यकीन है कि पुराना द्वार आज रात फिर खुलेगा?',
      '',
      '00:00:18.500 --> 00:00:25.000',
      'हाँ। सितारों की रेखाएँ सौ साल बाद ठीक उसी स्थान पर लौटी हैं।',
      '',
      '00:00:26.000 --> 00:00:34.000',
      'तैयार हो जाओ — असली संघर्ष अब शुरू होता है!',
      '',
      '00:00:35.000 --> 00:00:45.000',
      'ANIMEVERSE लाइसेंस्ड स्ट्रीम — अगला दृश्य लोड हो रहा है...',
      '',
    ].join('\n');
  }

  return [
    'WEBVTT',
    '',
    '00:00:01.000 --> 00:00:05.500',
    `${animeTitle} — Episode ${epNumber} (Official English Subtitles)`,
    '',
    '00:00:06.000 --> 00:00:11.500',
    'We have to reach the upper shrine before the midnight storm breaks.',
    '',
    '00:00:12.000 --> 00:00:18.000',
    'Are you certain the ancient meridian gate opens again tonight?',
    '',
    '00:00:18.500 --> 00:00:25.000',
    'Yes. The constellations have returned to the exact alignment from a century ago.',
    '',
    '00:00:26.000 --> 00:00:34.000',
    'Hold your ground — the real turning point begins right now!',
    '',
    '00:00:35.000 --> 00:00:45.000',
    'ANIMEVERSE Licensed Simulcast — streaming in crisp adaptive quality.',
    '',
  ].join('\n');
}
