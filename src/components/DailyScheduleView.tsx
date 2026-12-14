import {
  Bell,
  BellRing,
  BookOpen,
  CalendarClock,
  Clock,
  Play,
  Timer,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../services/api.ts';
import type {
  DailyScheduleResponse,
  DayOfWeek,
  ScheduleReleaseItem,
} from '../types/media.ts';
import type { AppRoute } from './Navbar.tsx';
import { ResilientImage } from './ResilientImage.tsx';

interface DailyScheduleViewProps {
  initialDay?: string;
  onNavigate: (route: AppRoute) => void;
}

type TimezoneDisplay = 'local' | 'ist' | 'jst' | 'utc';

const DAYS_META: { key: DayOfWeek; label: string; short: string }[] = [
  { key: 'monday', label: 'Monday', short: 'Mon' },
  { key: 'tuesday', label: 'Tuesday', short: 'Tue' },
  { key: 'wednesday', label: 'Wednesday', short: 'Wed' },
  { key: 'thursday', label: 'Thursday', short: 'Thu' },
  { key: 'friday', label: 'Friday', short: 'Fri' },
  { key: 'saturday', label: 'Saturday', short: 'Sat' },
  { key: 'sunday', label: 'Sunday', short: 'Sun' },
];

export function formatCountdown(targetIso: string, nowMs: number): string {
  const diff = new Date(targetIso).getTime() - nowMs;
  if (diff <= 0) return 'Live Now';
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (days > 0) return `${days}d ${pad(hours)}h ${pad(mins)}m ${pad(secs)}s`;
  return `${pad(hours)}h ${pad(mins)}m ${pad(secs)}s`;
}

export function formatReleaseTime(item: ScheduleReleaseItem, tz: TimezoneDisplay): string {
  if (tz === 'ist') return item.timeIst;
  if (tz === 'jst') return item.timeJst;
  if (tz === 'utc') return `${item.timeUtc} UTC`;
  try {
    const dt = new Date(item.nextReleaseIso);
    return dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return `${item.timeUtc} UTC`;
  }
}

export function DailyScheduleView({ initialDay, onNavigate }: DailyScheduleViewProps) {
  const { hasReminder, toggleReminder } = useAuth();
  const [schedule, setSchedule] = useState<DailyScheduleResponse | null>(null);
  const [mediaFilter, setMediaFilter] = useState<'all' | 'anime' | 'manga'>('all');
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>('monday');
  const [tz, setTz] = useState<TimezoneDisplay>('local');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Live 1-second tick for countdown timers
  useEffect(() => {
    const interval = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.getDailySchedule(mediaFilter);
        if (!active) return;
        setSchedule(res);
        if (initialDay && DAYS_META.some((d) => d.key === initialDay)) {
          setSelectedDay(initialDay as DayOfWeek);
        } else {
          setSelectedDay((prev) => (schedule ? prev : res.today));
        }
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load daily release schedule.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [mediaFilter, initialDay]);

  const dayReleases = useMemo(() => {
    if (!schedule) return [];
    return schedule.days[selectedDay] || [];
  }, [schedule, selectedDay]);

  const openMedia = (item: ScheduleReleaseItem) => {
    if (item.mediaType === 'anime') {
      onNavigate({ view: 'anime-detail', id: item.mediaId });
    } else {
      onNavigate({ view: 'manga-detail', id: item.mediaId });
    }
  };

  return (
    <div className="space-y-8">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 border-b border-slate-200 dark:border-white/10 pb-6">
        <div>
          <p className="text-xs font-medium text-sky-600 dark:text-sky-400">
            Daily Simulcast & Simulpub Calendar
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-1">
            Daily Release Schedule
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 max-w-2xl">
            Track exact broadcast timings and live countdowns for upcoming licensed anime episodes and MANGA Plus / official manga chapters across the week.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Media Filter Segmented Control */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-white/6">
            {([
              { id: 'all', label: 'All Drops' },
              { id: 'anime', label: 'Anime' },
              { id: 'manga', label: 'Manga' },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMediaFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  mediaFilter === tab.id
                    ? 'bg-white dark:bg-violet-600 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Timezone Selector */}
          <label className="flex items-center gap-2 h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] text-xs font-medium text-slate-700 dark:text-slate-200">
            <Clock className="w-3.5 h-3.5 text-violet-500" />
            <select
              aria-label="Select schedule timezone"
              value={tz}
              onChange={(e) => setTz(e.target.value as TimezoneDisplay)}
              className="bg-transparent focus:outline-none"
            >
              <option value="local" className="bg-white dark:bg-[#11121E]">
                Local Time
              </option>
              <option value="ist" className="bg-white dark:bg-[#11121E]">
                IST (India)
              </option>
              <option value="jst" className="bg-white dark:bg-[#11121E]">
                JST (Japan)
              </option>
              <option value="utc" className="bg-white dark:bg-[#11121E]">
                UTC
              </option>
            </select>
          </label>
        </div>
      </div>

      {/* Imminent "Airing / Publishing Next" Spotlight */}
      {!loading && schedule && schedule.upNext.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Timer className="w-4 h-4 text-violet-500" />
              Releasing Next
            </h2>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              Current time: {new Date(nowMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {schedule.upNext.slice(0, 3).map((item) => {
              const reminded = hasReminder(item.id);
              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] p-4 flex items-center gap-4 hover:border-violet-500/60 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => openMedia(item)}
                    className="w-16 h-20 rounded-xl overflow-hidden shrink-0 border border-slate-200 dark:border-white/10"
                  >
                    <ResilientImage
                      src={item.coverImage}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  </button>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                      <span className="text-violet-600 dark:text-violet-400 font-semibold">
                        {item.releaseNumberLabel} · {item.dayOfWeek.slice(0, 3).toUpperCase()}
                      </span>
                      <span className="text-sky-600 dark:text-sky-400 font-semibold">
                        {formatCountdown(item.nextReleaseIso, nowMs)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => openMedia(item)}
                      className="font-display text-sm font-bold text-slate-900 dark:text-white hover:text-violet-600 dark:hover:text-violet-400 truncate block w-full text-left"
                    >
                      {item.title}
                    </button>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {formatReleaseTime(item, tz)} · {item.provider}
                    </p>
                  </div>

                  <button
                    type="button"
                    aria-label={reminded ? 'Remove release reminder' : 'Set release reminder'}
                    onClick={() =>
                      toggleReminder({
                        scheduleId: item.id,
                        title: item.title,
                        mediaType: item.mediaType,
                        releaseDay: item.dayOfWeek,
                      })
                    }
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                      reminded
                        ? 'border-violet-500 bg-violet-600 text-white'
                        : 'border-slate-200 dark:border-white/10 text-slate-500 hover:text-violet-500'
                    }`}
                  >
                    {reminded ? <BellRing className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Day of Week Selector Tabs */}
      <div
        role="tablist"
        aria-label="Days of the week"
        className="grid grid-cols-7 gap-2 overflow-x-auto pb-1"
      >
        {DAYS_META.map((d) => {
          const isToday = schedule?.today === d.key;
          const isSelected = selectedDay === d.key;
          const count = schedule?.days[d.key]?.length ?? 0;

          return (
            <button
              key={d.key}
              role="tab"
              aria-selected={isSelected}
              type="button"
              onClick={() => setSelectedDay(d.key)}
              className={`min-w-[82px] px-3 py-3 rounded-xl border text-center transition-colors ${
                isSelected
                  ? 'border-violet-500 bg-violet-600 text-white'
                  : 'border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] text-slate-700 dark:text-slate-300 hover:border-violet-500/50'
              }`}
            >
              <div className="font-display text-sm font-bold whitespace-nowrap">
                <span className="hidden sm:inline">{d.label}</span>
                <span className="sm:hidden">{d.short}</span>
              </div>
              <div
                className={`text-[11px] font-mono tabular-nums mt-0.5 ${
                  isSelected ? 'text-violet-100' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {isToday ? `Today · ${count}` : `${count} drops`}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Day Schedule Timeline */}
      {error ? (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-600 dark:text-rose-300">
          {error}
        </div>
      ) : loading ? (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-28 rounded-2xl bg-slate-200 dark:bg-white/8 animate-pulse"
            />
          ))}
        </div>
      ) : dayReleases.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] p-12 text-center">
          <CalendarClock className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
            No {mediaFilter === 'all' ? 'releases' : mediaFilter} scheduled for{' '}
            {DAYS_META.find((d) => d.key === selectedDay)?.label}
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Switch to another weekday or reset the Anime / Manga filter above.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {dayReleases.map((item) => {
            const reminded = hasReminder(item.id);
            const countdown = formatCountdown(item.nextReleaseIso, nowMs);
            const languagesLine =
              item.mediaType === 'anime'
                ? `Audio: ${(item.audioLanguages || []).join(', ')} · Sub: ${(item.subtitleLanguages || []).join(', ')}`
                : `Languages: ${(item.mangaLanguages || []).join(', ')}`;

            return (
              <article
                key={item.id}
                className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11121E] p-4 sm:p-5 flex flex-col md:flex-row md:items-center gap-4 sm:gap-6 hover:border-violet-500/50 transition-colors"
              >
                {/* Exact Timing Column */}
                <div className="md:w-44 shrink-0 flex md:flex-col items-baseline md:items-start justify-between gap-1 border-b md:border-b-0 md:border-r border-slate-200 dark:border-white/8 pb-3 md:pb-0 md:pr-5">
                  <span className="font-mono text-lg sm:text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {formatReleaseTime(item, tz)}
                  </span>
                  <div className="text-xs font-mono tabular-nums">
                    {item.isReleasedToday ? (
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                        Released Today
                      </span>
                    ) : (
                      <span className="text-violet-600 dark:text-violet-400 font-semibold">
                        In {countdown}
                      </span>
                    )}
                  </div>
                  <span className="hidden md:block text-[11px] font-mono text-slate-400 dark:text-slate-500 tabular-nums mt-1">
                    {item.timeJst} / {item.timeIst}
                  </span>
                </div>

                {/* Artwork + Details */}
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => openMedia(item)}
                    className="w-16 sm:w-20 aspect-[3/4] rounded-xl overflow-hidden shrink-0 border border-slate-200 dark:border-white/10"
                  >
                    <ResilientImage
                      src={item.coverImage}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  </button>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">
                        {item.mediaType === 'anime' ? 'ANIME' : 'MANGA'} · {item.releaseNumberLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.provider}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => openMedia(item)}
                      className="font-display text-lg font-bold text-slate-900 dark:text-white hover:text-violet-600 dark:hover:text-violet-400 transition-colors text-left truncate block w-full"
                    >
                      {item.title}
                    </button>

                    <p className="text-sm text-slate-600 dark:text-slate-300 truncate">
                      {item.releaseTitle}
                    </p>

                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {item.genres.join(' · ')} / {languagesLine}
                    </p>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2.5 shrink-0 pt-2 md:pt-0">
                  <button
                    type="button"
                    onClick={() =>
                      toggleReminder({
                        scheduleId: item.id,
                        title: item.title,
                        mediaType: item.mediaType,
                        releaseDay: item.dayOfWeek,
                      })
                    }
                    className={`h-10 px-3.5 rounded-xl border text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                      reminded
                        ? 'border-violet-500 bg-violet-600/15 text-violet-700 dark:text-violet-300'
                        : 'border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-violet-500'
                    }`}
                  >
                    {reminded ? <BellRing className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
                    {reminded ? 'Reminded' : 'Remind Me'}
                  </button>

                  <button
                    type="button"
                    onClick={() => openMedia(item)}
                    className="h-10 px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap"
                  >
                    {item.mediaType === 'anime' ? (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" />
                        Watch Series
                      </>
                    ) : (
                      <>
                        <BookOpen className="w-3.5 h-3.5" />
                        Read Manga
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
