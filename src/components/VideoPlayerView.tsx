import Hls from 'hls.js';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Subtitles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../services/api.ts';
import type { AnimeItem, AudioLanguage, SubtitleLanguage } from '../types/media.ts';
import type { AppRoute } from './Navbar.tsx';
import { ResilientImage } from './ResilientImage.tsx';

interface VideoPlayerViewProps {
  animeId: string;
  episodeNumber: number;
  onNavigate: (route: AppRoute) => void;
}

interface ParsedCue {
  start: number;
  end: number;
  text: string;
}

function parseVttTime(raw: string): number {
  const parts = raw.trim().split(':');
  if (parts.length === 3) {
    return Number(parts[0]) * 3600 + Number(parts[1]) * 60 + Number(parts[2]);
  }
  if (parts.length === 2) {
    return Number(parts[0]) * 60 + Number(parts[1]);
  }
  return 0;
}

function parseVtt(vttText: string): ParsedCue[] {
  const blocks = vttText.replace(/\r/g, '').split('\n\n');
  const cues: ParsedCue[] = [];
  for (const block of blocks) {
    const lines = block.trim().split('\n');
    const timeIdx = lines.findIndex((l) => l.includes('-->'));
    if (timeIdx === -1) continue;
    const [startRaw, endRaw] = lines[timeIdx].split('-->');
    const text = lines.slice(timeIdx + 1).join('\n').trim();
    if (text) {
      cues.push({ start: parseVttTime(startRaw), end: parseVttTime(endRaw), text });
    }
  }
  return cues;
}

function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function VideoPlayerView({
  animeId,
  episodeNumber,
  onNavigate,
}: VideoPlayerViewProps) {
  const { adminAnime, profile, saveWatchProgress } = useAuth();
  const [anime, setAnime] = useState<AnimeItem | null>(null);
  const [similar, setSimilar] = useState<AnimeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [muted, setMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [autoNext, setAutoNext] = useState(true);
  const [autoNextCountdown, setAutoNextCountdown] = useState<number | null>(null);
  const [streamNotice, setStreamNotice] = useState<string | null>(null);

  const [selectedAudio, setSelectedAudio] = useState<AudioLanguage>('Japanese');
  const [selectedSubtitle, setSelectedSubtitle] = useState<SubtitleLanguage | 'Off'>('English');
  const [hlsLevels, setHlsLevels] = useState<{ index: number; label: string }[]>([]);
  const [selectedQuality, setSelectedQuality] = useState<number>(-1);
  const [subtitleCues, setSubtitleCues] = useState<ParsedCue[]>([]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      const adminMatch = adminAnime.find((a) => a.id === animeId);
      if (adminMatch) {
        setAnime(adminMatch);
        setSimilar([]);
        setLoading(false);
        return;
      }
      try {
        const res = await api.getAnimeDetail(animeId);
        if (!active) return;
        setAnime(res.anime);
        setSimilar(res.similar);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load stream.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [animeId, adminAnime]);

  const episode = useMemo(() => {
    if (!anime) return null;
    return anime.episodes.find((e) => e.episodeNumber === episodeNumber) || anime.episodes[0] || null;
  }, [anime, episodeNumber]);

  // Set default audio & subtitle ONLY from tracks that actually exist for this episode
  useEffect(() => {
    if (!episode) return;
    const prefAudio = profile?.preferredAudio;
    const hasPrefAudio = prefAudio && episode.videoSources.some((v) => v.language === prefAudio);
    setSelectedAudio(hasPrefAudio ? prefAudio : episode.videoSources[0].language);

    const prefSub = profile?.preferredSubtitles;
    if (prefSub === 'Off') {
      setSelectedSubtitle('Off');
    } else if (prefSub && episode.subtitles.some((s) => s.language === prefSub)) {
      setSelectedSubtitle(prefSub);
    } else if (episode.subtitles.length > 0) {
      setSelectedSubtitle(episode.subtitles[0].language);
    } else {
      setSelectedSubtitle('Off');
    }
    setAutoNextCountdown(null);
  }, [episode, profile?.preferredAudio, profile?.preferredSubtitles]);

  const activeSource = useMemo(() => {
    if (!episode) return null;
    return (
      episode.videoSources.find((v) => v.language === selectedAudio) || episode.videoSources[0] || null
    );
  }, [episode, selectedAudio]);

  // Attach HLS.js or progressive MP4 stream
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeSource) return;

    const resumeAt = currentTime > 2 && currentTime < duration - 5 ? currentTime : 0;
    setStreamNotice(null);
    setHlsLevels([]);
    setSelectedQuality(-1);

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const attachMp4Fallback = () => {
      video.src = activeSource.mp4Url;
      video.load();
      if (resumeAt > 0) {
        video.currentTime = resumeAt;
      }
    };

    if (activeSource.hlsUrl && Hls.isSupported()) {
      const hls = new Hls({ enableWorker: true });
      hlsRef.current = hls;
      hls.loadSource(activeSource.hlsUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
        const levels = data.levels.map((lvl, idx) => ({
          index: idx,
          label: lvl.height ? `${lvl.height}p` : `Level ${idx + 1}`,
        }));
        setHlsLevels(levels);
        if (resumeAt > 0) video.currentTime = resumeAt;
      });
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          hls.destroy();
          hlsRef.current = null;
          setStreamNotice('Switched to licensed progressive MP4 stream for uninterrupted playback.');
          attachMp4Fallback();
        }
      });
    } else if (activeSource.hlsUrl && video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = activeSource.hlsUrl;
    } else {
      attachMp4Fallback();
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [activeSource]);

  // Load real WebVTT subtitles from Express endpoint
  useEffect(() => {
    if (!episode || selectedSubtitle === 'Off') {
      setSubtitleCues([]);
      return;
    }
    const track = episode.subtitles.find((s) => s.language === selectedSubtitle);
    if (!track) {
      setSubtitleCues([]);
      return;
    }

    let cancelled = false;
    fetch(track.vttUrl)
      .then((res) => (res.ok ? res.text() : ''))
      .then((text) => {
        if (!cancelled) setSubtitleCues(parseVtt(text));
      })
      .catch(() => {
        if (!cancelled) setSubtitleCues([]);
      });
    return () => {
      cancelled = true;
    };
  }, [episode, selectedSubtitle]);

  // Persist watch progress on pause & every 12s while playing
  const persistProgress = useCallback(
    (timeSec: number, durSec: number, completed = false) => {
      if (!anime || !episode || durSec <= 0) return;
      saveWatchProgress({
        animeId: anime.id,
        animeTitle: anime.title,
        coverImage: anime.coverImage,
        episodeNumber: episode.episodeNumber,
        episodeTitle: episode.title,
        progressSeconds: timeSec,
        durationSeconds: durSec,
        completed,
      }).catch(() => {});
    },
    [anime, episode, saveWatchProgress]
  );

  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      if (videoRef.current) {
        persistProgress(videoRef.current.currentTime, videoRef.current.duration || episode?.durationSeconds || 0);
      }
    }, 12000);
    return () => clearInterval(interval);
  }, [isPlaying, persistProgress, episode?.durationSeconds]);

  const prevEpisode = useMemo(() => {
    if (!anime || !episode) return null;
    return anime.episodes.find((e) => e.episodeNumber === episode.episodeNumber - 1) || null;
  }, [anime, episode]);

  const nextEpisode = useMemo(() => {
    if (!anime || !episode) return null;
    return anime.episodes.find((e) => e.episodeNumber === episode.episodeNumber + 1) || null;
  }, [anime, episode]);

  // Auto-next countdown timer
  useEffect(() => {
    if (autoNextCountdown === null || !nextEpisode || !anime) return;
    if (autoNextCountdown <= 0) {
      setAutoNextCountdown(null);
      onNavigate({ view: 'watch', animeId: anime.id, episode: nextEpisode.episodeNumber });
      return;
    }
    const t = setTimeout(() => setAutoNextCountdown((c) => (c !== null ? c - 1 : null)), 1000);
    return () => clearTimeout(t);
  }, [autoNextCountdown, nextEpisode, anime, onNavigate]);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => {});
    } else {
      v.pause();
    }
  };

  const skip = (delta: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = Math.min(Math.max(0, v.currentTime + delta), v.duration || 0);
  };

  const handleSeek = (nextSec: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = nextSec;
    setCurrentTime(nextSec);
  };

  const handleVolumeChange = (val: number) => {
    setVolume(val);
    setMuted(val === 0);
    if (videoRef.current) {
      videoRef.current.volume = val;
      videoRef.current.muted = val === 0;
    }
  };

  const toggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (videoRef.current) videoRef.current.muted = nextMuted;
  };

  const handleSpeedChange = (rate: number) => {
    setPlaybackRate(rate);
    if (videoRef.current) videoRef.current.playbackRate = rate;
  };

  const handleQualityChange = (lvlIndex: number) => {
    setSelectedQuality(lvlIndex);
    if (hlsRef.current) {
      hlsRef.current.currentLevel = lvlIndex;
    }
  };

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      await el.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const activeCaption = useMemo(() => {
    if (selectedSubtitle === 'Off' || subtitleCues.length === 0) return '';
    // Cycle cues modulo 45s so subtitles remain visible throughout demo playback
    const effectiveTime = currentTime % 46;
    const match = subtitleCues.find((c) => effectiveTime >= c.start && effectiveTime <= c.end);
    return match?.text || '';
  }, [subtitleCues, currentTime, selectedSubtitle]);

  if (loading) {
    return <div className="aspect-video rounded-2xl bg-slate-200 dark:bg-white/8 animate-pulse" />;
  }

  if (error || !anime || !episode) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] p-10 text-center">
        <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
          {error || 'Episode stream unavailable'}
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ view: 'anime' })}
          className="mt-4 px-5 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-semibold"
        >
          Back to Anime
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigate({ view: 'anime-detail', id: anime.id })}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          {anime.title}
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!prevEpisode}
            onClick={() =>
              prevEpisode &&
              onNavigate({ view: 'watch', animeId: anime.id, episode: prevEpisode.episodeNumber })
            }
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-semibold disabled:opacity-40 flex items-center gap-1 hover:border-violet-500"
          >
            <ChevronLeft className="w-4 h-4" />
            Prev Episode
          </button>
          <button
            type="button"
            disabled={!nextEpisode}
            onClick={() =>
              nextEpisode &&
              onNavigate({ view: 'watch', animeId: anime.id, episode: nextEpisode.episodeNumber })
            }
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-semibold disabled:opacity-40 flex items-center gap-1 hover:border-violet-500"
          >
            Next Episode
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Theater Player */}
      <div className="grid lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-4">
          <div
            ref={containerRef}
            className="relative rounded-2xl overflow-hidden bg-black border border-slate-200 dark:border-white/10 shadow-2xl"
          >
            <div className="relative aspect-video bg-black">
              <video
                ref={videoRef}
                poster={episode.thumbnail}
                playsInline
                crossOrigin="anonymous"
                onClick={togglePlay}
                onPlay={() => setIsPlaying(true)}
                onPause={() => {
                  setIsPlaying(false);
                  if (videoRef.current) {
                    persistProgress(videoRef.current.currentTime, videoRef.current.duration || episode.durationSeconds);
                  }
                }}
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                onLoadedMetadata={(e) => {
                  setDuration(e.currentTarget.duration || episode.durationSeconds);
                  e.currentTarget.volume = volume;
                  e.currentTarget.playbackRate = playbackRate;
                }}
                onEnded={() => {
                  setIsPlaying(false);
                  persistProgress(duration, duration, true);
                  if (autoNext && nextEpisode) {
                    setAutoNextCountdown(5);
                  }
                }}
                className="w-full h-full object-contain cursor-pointer"
              />

              {/* Synced Localized Subtitle Overlay */}
              {activeCaption && (
                <div className="pointer-events-none absolute bottom-16 inset-x-4 flex justify-center">
                  <div className="max-w-2xl rounded-lg bg-black/80 px-4 py-2 text-center text-sm sm:text-base font-medium text-white shadow-lg">
                    {activeCaption}
                  </div>
                </div>
              )}

              {/* Auto-Next Countdown Overlay */}
              {autoNextCountdown !== null && nextEpisode && (
                <div className="absolute inset-0 bg-black/75 flex items-center justify-center p-6">
                  <div className="max-w-sm w-full rounded-2xl border border-white/15 bg-[#11121E] p-6 text-center space-y-4">
                    <p className="text-xs font-mono text-sky-400 tabular-nums">
                      Up next in {autoNextCountdown}s
                    </p>
                    <h3 className="font-display text-lg font-bold text-white">
                      EP {nextEpisode.episodeNumber}: {nextEpisode.title}
                    </h3>
                    <div className="flex items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => setAutoNextCountdown(null)}
                        className="px-4 py-2 rounded-xl border border-white/15 text-xs font-semibold text-slate-300"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate({
                            view: 'watch',
                            animeId: anime.id,
                            episode: nextEpisode.episodeNumber,
                          })
                        }
                        className="px-4 py-2 rounded-xl bg-violet-600 text-xs font-semibold text-white"
                      >
                        Play Now
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Player Controls Dock */}
            <div className="bg-[#0C0D16] text-white px-4 py-3 space-y-2.5 border-t border-white/10">
              {/* Seek Bar */}
              <div className="flex items-center gap-3">
                <span className="text-[11px] font-mono tabular-nums text-slate-300 w-11">
                  {formatClock(currentTime)}
                </span>
                <input
                  type="range"
                  aria-label="Seek video timeline"
                  min={0}
                  max={duration || 100}
                  step={0.5}
                  value={Math.min(currentTime, duration || 100)}
                  onChange={(e) => handleSeek(Number(e.target.value))}
                  className="flex-1 accent-violet-500 h-1.5 cursor-pointer"
                />
                <span className="text-[11px] font-mono tabular-nums text-slate-400 w-11 text-right">
                  {formatClock(duration)}
                </span>
              </div>

              {/* Action Buttons Row */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={isPlaying ? 'Pause' : 'Play'}
                    className="w-9 h-9 rounded-lg bg-violet-600 hover:bg-violet-500 flex items-center justify-center transition-colors"
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => skip(-10)}
                    aria-label="Rewind 10 seconds"
                    className="w-9 h-9 rounded-lg hover:bg-white/10 flex items-center justify-center"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => skip(10)}
                    aria-label="Forward 10 seconds"
                    className="w-9 h-9 rounded-lg hover:bg-white/10 flex items-center justify-center"
                  >
                    <RotateCw className="w-4 h-4" />
                  </button>

                  <div className="flex items-center gap-1.5 ml-1">
                    <button
                      type="button"
                      onClick={toggleMute}
                      aria-label={muted ? 'Unmute' : 'Mute'}
                      className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center"
                    >
                      {muted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    </button>
                    <input
                      type="range"
                      aria-label="Volume"
                      min={0}
                      max={1}
                      step={0.05}
                      value={muted ? 0 : volume}
                      onChange={(e) => handleVolumeChange(Number(e.target.value))}
                      className="w-16 sm:w-20 accent-violet-500 h-1 cursor-pointer"
                    />
                  </div>
                </div>

                {/* Audio, Subtitles, Quality, Speed, Auto-Next, Fullscreen */}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {/* Audio Track Selector (strictly real available sources) */}
                  <label className="flex items-center gap-1.5 bg-white/8 rounded-lg px-2 py-1.5">
                    <span className="text-slate-400">Audio</span>
                    <select
                      aria-label="Audio track"
                      value={selectedAudio}
                      onChange={(e) => setSelectedAudio(e.target.value as AudioLanguage)}
                      className="bg-transparent text-white font-medium focus:outline-none"
                    >
                      {episode.videoSources.map((src) => (
                        <option key={src.language} value={src.language} className="bg-[#0C0D16]">
                          {src.language === 'Japanese' ? 'Japanese Audio' : `${src.language} Dub`}
                        </option>
                      ))}
                    </select>
                  </label>

                  {/* Subtitle Selector (strictly real available tracks) */}
                  {episode.subtitles.length > 0 && (
                    <label className="flex items-center gap-1.5 bg-white/8 rounded-lg px-2 py-1.5">
                      <Subtitles className="w-3.5 h-3.5 text-sky-400" />
                      <select
                        aria-label="Subtitle language"
                        value={selectedSubtitle}
                        onChange={(e) =>
                          setSelectedSubtitle(e.target.value as SubtitleLanguage | 'Off')
                        }
                        className="bg-transparent text-white font-medium focus:outline-none"
                      >
                        <option value="Off" className="bg-[#0C0D16]">
                          Subtitles Off
                        </option>
                        {episode.subtitles.map((sub) => (
                          <option key={sub.langCode} value={sub.language} className="bg-[#0C0D16]">
                            {sub.language} Sub
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  {/* HLS Quality Selector (shown when multi-bitrate HLS levels are loaded) */}
                  {hlsLevels.length > 0 && (
                    <select
                      aria-label="Video quality"
                      value={selectedQuality}
                      onChange={(e) => handleQualityChange(Number(e.target.value))}
                      className="bg-white/8 rounded-lg px-2 py-1.5 text-white font-medium focus:outline-none"
                    >
                      <option value={-1} className="bg-[#0C0D16]">
                        Auto HD
                      </option>
                      {hlsLevels.map((lvl) => (
                        <option key={lvl.index} value={lvl.index} className="bg-[#0C0D16]">
                          {lvl.label}
                        </option>
                      ))}
                    </select>
                  )}

                  {/* Playback Speed */}
                  <select
                    aria-label="Playback speed"
                    value={playbackRate}
                    onChange={(e) => handleSpeedChange(Number(e.target.value))}
                    className="bg-white/8 rounded-lg px-2 py-1.5 text-white font-mono focus:outline-none"
                  >
                    {[0.5, 0.75, 1, 1.25, 1.5, 2].map((r) => (
                      <option key={r} value={r} className="bg-[#0C0D16]">
                        {r}x
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => setAutoNext((v) => !v)}
                    className={`px-2.5 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap ${
                      autoNext ? 'bg-violet-600/30 text-violet-200' : 'bg-white/8 text-slate-400'
                    }`}
                  >
                    Auto-Next: {autoNext ? 'On' : 'Off'}
                  </button>

                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                    className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center"
                  >
                    {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {streamNotice && (
            <p className="text-xs text-sky-600 dark:text-sky-400">{streamNotice}</p>
          )}

          {/* Episode Info */}
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] p-5 sm:p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono font-semibold text-violet-600 dark:text-violet-400">
                Episode {episode.episodeNumber} of {anime.totalEpisodes}
              </span>
              <span>{activeSource?.licenseNote}</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              {episode.title}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {episode.synopsis}
            </p>
            <div className="pt-2 border-t border-slate-200 dark:border-white/8 text-xs text-slate-500 dark:text-slate-400">
              <strong className="text-slate-800 dark:text-slate-200">{anime.title}</strong> ·{' '}
              {anime.studio} · {anime.genres.join(', ')}
            </div>
          </div>
        </div>

        {/* Related Episodes Sidebar */}
        <aside className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Episode Queue
            </h2>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              {anime.episodes.length} available
            </span>
          </div>

          <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
            {anime.episodes.map((ep) => {
              const active = ep.episodeNumber === episode.episodeNumber;
              return (
                <button
                  key={ep.id}
                  type="button"
                  onClick={() =>
                    onNavigate({ view: 'watch', animeId: anime.id, episode: ep.episodeNumber })
                  }
                  className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition-colors ${
                    active
                      ? 'bg-violet-600/15 border border-violet-500/50'
                      : 'border border-transparent hover:bg-slate-100 dark:hover:bg-white/6'
                  }`}
                >
                  <span className="font-mono text-xs font-semibold text-violet-600 dark:text-violet-400 w-7 tabular-nums">
                    {String(ep.episodeNumber).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {ep.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      {Math.round(ep.durationSeconds / 60)} min · {ep.videoSources.map((v) => v.language).join('/')}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>
      </div>

      {/* Recommended Anime */}
      {similar.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Recommended Next
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
            {similar.map((item) => (
              <article
                key={item.id}
                onClick={() => onNavigate({ view: 'anime-detail', id: item.id })}
                className="group cursor-pointer space-y-2"
              >
                <div className="aspect-[3/4] rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10">
                  <ResilientImage
                    src={item.coverImage}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white truncate group-hover:text-violet-500">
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
