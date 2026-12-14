-- ANIMEVERSE Normalized Relational Schema (PostgreSQL 16 Reference DDL)
-- Entities: Users, Anime, Episodes, VideoSources, Subtitles, Manga, Chapters,
-- MangaPages, Genres, Watchlists, Favorites, WatchHistory, ReadingProgress,
-- UserPreferences, and DailySchedule.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firebase_uid VARCHAR(128) UNIQUE NOT NULL,
  email VARCHAR(254) UNIQUE NOT NULL,
  display_name VARCHAR(80) NOT NULL,
  password_hash TEXT,
  role VARCHAR(20) NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  avatar_url VARCHAR(512),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_preferences (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  preferred_audio VARCHAR(20) NOT NULL DEFAULT 'Japanese' CHECK (preferred_audio IN ('Japanese', 'English', 'Hindi')),
  preferred_subtitles VARCHAR(20) NOT NULL DEFAULT 'English' CHECK (preferred_subtitles IN ('English', 'Hindi', 'Off')),
  preferred_manga_lang VARCHAR(20) NOT NULL DEFAULT 'English' CHECK (preferred_manga_lang IN ('English', 'Hindi')),
  theme VARCHAR(10) NOT NULL DEFAULT 'dark' CHECK (theme IN ('dark', 'light')),
  auto_next_episode BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS genres (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(64) UNIQUE NOT NULL,
  name VARCHAR(64) UNIQUE NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS anime (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(128) UNIQUE NOT NULL,
  title VARCHAR(200) NOT NULL,
  alt_title VARCHAR(200),
  synopsis TEXT NOT NULL,
  studio VARCHAR(120) NOT NULL,
  release_year INT NOT NULL CHECK (release_year BETWEEN 1950 AND 2035),
  rating NUMERIC(3,1) NOT NULL DEFAULT 0.0 CHECK (rating BETWEEN 0 AND 10),
  total_episodes INT NOT NULL DEFAULT 1,
  format VARCHAR(16) NOT NULL CHECK (format IN ('TV', 'Movie')),
  status VARCHAR(20) NOT NULL CHECK (status IN ('Ongoing', 'Completed')),
  cover_image VARCHAR(512) NOT NULL,
  banner_image VARCHAR(512) NOT NULL,
  licensed_provider VARCHAR(120) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS anime_genres (
  anime_id UUID NOT NULL REFERENCES anime(id) ON DELETE CASCADE,
  genre_id INT NOT NULL REFERENCES genres(id) ON DELETE CASCADE,
  PRIMARY KEY (anime_id, genre_id)
);

CREATE TABLE IF NOT EXISTS episodes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  anime_id UUID NOT NULL REFERENCES anime(id) ON DELETE CASCADE,
  episode_number INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  synopsis TEXT,
  duration_seconds INT NOT NULL DEFAULT 1440,
  thumbnail_url VARCHAR(512),
  aired_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (anime_id, episode_number)
);

CREATE TABLE IF NOT EXISTS video_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  episode_id UUID NOT NULL REFERENCES episodes(id) ON DELETE CASCADE,
  provider VARCHAR(120) NOT NULL,
  stream_type VARCHAR(16) NOT NULL CHECK (stream_type IN ('hls', 'mp4')),
  stream_url VARCHAR(512) NOT NULL,
  audio_language VARCHAR(24) NOT NULL CHECK (audio_language IN ('Japanese', 'English', 'Hindi')),
  quality VARCHAR(16) NOT NULL DEFAULT '1080p',
  is_licensed BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS subtitles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  episode_id UUID NOT NULL REFERENCES episodes(id) ON DELETE CASCADE,
  language VARCHAR(24) NOT NULL CHECK (language IN ('English', 'Hindi')),
  lang_code VARCHAR(8) NOT NULL,
  vtt_url VARCHAR(512) NOT NULL,
  UNIQUE (episode_id, lang_code)
);

CREATE TABLE IF NOT EXISTS manga (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(128) UNIQUE NOT NULL,
  title VARCHAR(200) NOT NULL,
  alt_title VARCHAR(200),
  author VARCHAR(120) NOT NULL,
  artist VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  status VARCHAR(20) NOT NULL CHECK (status IN ('Ongoing', 'Completed')),
  publisher VARCHAR(120) NOT NULL,
  cover_image VARCHAR(512) NOT NULL,
  latest_chapter INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS manga_genres (
  manga_id UUID NOT NULL REFERENCES manga(id) ON DELETE CASCADE,
  genre_id INT NOT NULL REFERENCES genres(id) ON DELETE CASCADE,
  PRIMARY KEY (manga_id, genre_id)
);

CREATE TABLE IF NOT EXISTS chapters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  manga_id UUID NOT NULL REFERENCES manga(id) ON DELETE CASCADE,
  chapter_number INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (manga_id, chapter_number)
);

CREATE TABLE IF NOT EXISTS manga_pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chapter_id UUID NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
  page_number INT NOT NULL,
  language VARCHAR(20) NOT NULL CHECK (language IN ('English', 'Hindi')),
  image_url VARCHAR(512) NOT NULL,
  UNIQUE (chapter_id, page_number, language)
);

CREATE TABLE IF NOT EXISTS watchlists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  anime_id UUID NOT NULL REFERENCES anime(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'plan_to_watch' CHECK (status IN ('watching', 'completed', 'plan_to_watch')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, anime_id)
);

CREATE TABLE IF NOT EXISTS favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  media_type VARCHAR(10) NOT NULL CHECK (media_type IN ('anime', 'manga')),
  media_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, media_type, media_id)
);

CREATE TABLE IF NOT EXISTS watch_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  episode_id UUID NOT NULL REFERENCES episodes(id) ON DELETE CASCADE,
  progress_seconds INT NOT NULL DEFAULT 0,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, episode_id)
);

CREATE TABLE IF NOT EXISTS reading_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  chapter_id UUID NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
  page_number INT NOT NULL DEFAULT 1,
  bookmarked BOOLEAN NOT NULL DEFAULT FALSE,
  language VARCHAR(20) NOT NULL DEFAULT 'English',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, chapter_id)
);

CREATE TABLE IF NOT EXISTS daily_schedule (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  media_type VARCHAR(10) NOT NULL CHECK (media_type IN ('anime', 'manga')),
  media_slug VARCHAR(128) NOT NULL,
  release_day VARCHAR(16) NOT NULL CHECK (release_day IN ('monday','tuesday','wednesday','thursday','friday','saturday','sunday')),
  release_hour_utc INT NOT NULL CHECK (release_hour_utc BETWEEN 0 AND 23),
  release_minute_utc INT NOT NULL CHECK (release_minute_utc BETWEEN 0 AND 59),
  next_number INT NOT NULL,
  release_title VARCHAR(200) NOT NULL,
  provider VARCHAR(120) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_anime_status_format ON anime(status, format);
CREATE INDEX IF NOT EXISTS idx_episodes_anime_num ON episodes(anime_id, episode_number);
CREATE INDEX IF NOT EXISTS idx_chapters_manga_num ON chapters(manga_id, chapter_number);
CREATE INDEX IF NOT EXISTS idx_schedule_day ON daily_schedule(release_day, release_hour_utc, release_minute_utc);
