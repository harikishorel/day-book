'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { DayView } from '@/components/calendar/day-view';
import { MonthView } from '@/components/calendar/month-view';
import type { ViewProps } from '@/components/calendar/shared';
import { WeekView } from '@/components/calendar/week-view';
import { YearView } from '@/components/calendar/year-view';
import { EntryModal } from '@/components/entry-modal';
import { Select, type SelectOption } from '@/components/select';
import { Button, SegmentedControl, buttonStyles, pressable, surfaceCard } from '@/components/ui';
import {
  CALENDAR_MAX_YEAR,
  CALENDAR_MIN_YEAR,
  DEFAULT_CALENDAR_VIEW,
  MONTH_NAMES,
  addMonths,
  addYears,
  daysInMonth,
  dayOf,
  isoFrom,
  monthKey,
  monthOf,
  monthsAround,
  viewTitle,
  yearOf,
  type CalendarView,
} from '@/lib/calendar';
import type { CalendarSeed, EntryView } from '@/lib/types';
import { addDays, cn } from '@/lib/utils';
import {
  CalendarStoreContext,
  createCalendarStore,
  useCalendarStore,
  useCalendarStoreApi,
} from '@/stores/calendar-store';

export type AppleCalendarStudioProps = {
  workspaceId: string;
  workspaceLabel: string;
  isOfficial: boolean;
  showAuthors: boolean;
  /** Server "today" (YYYY-MM-DD in APP_TIMEZONE). Passed down so server and client agree. */
  today: string;
  timeZone: string;
  initialDate: string;
  initialView: CalendarView;
  initialModule?: string;
  knownModules: string[];
  /** Entries for the month of `initialDate` and the months either side. */
  seed: CalendarSeed;
};

const MONTH_OPTIONS: SelectOption[] = MONTH_NAMES.map((name, index) => ({ value: String(index + 1), label: name }));

const VIEW_OPTIONS = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
] as const satisfies ReadonlyArray<{ value: CalendarView; label: string }>;

/**
 * Calendar controller: month/year quick-jump, Day / Week / Month / Year views, module filter.
 * Date, view and module are plain local state, so changing them never waits on the server. All data
 * comes from the in-memory store, which only fetches months or years it has not seen yet.
 */
export function AppleCalendarStudio(props: AppleCalendarStudioProps) {
  // One store per mount (and so per request on the server). Remount with a key to start from scratch.
  const [store] = useState(() => createCalendarStore({ workspaceId: props.workspaceId, seed: props.seed }));

  return (
    <CalendarStoreContext.Provider value={store}>
      <Studio {...props} />
    </CalendarStoreContext.Provider>
  );
}

function Studio({
  workspaceLabel,
  isOfficial,
  showAuthors,
  today,
  timeZone,
  initialDate,
  initialView,
  initialModule,
  knownModules,
  seed,
}: AppleCalendarStudioProps) {
  const router = useRouter();
  const store = useCalendarStoreApi();

  const [date, setDate] = useState(initialDate);
  const [view, setView] = useState<CalendarView>(initialView);
  const [moduleFilter, setModuleFilter] = useState<string | undefined>(initialModule);
  const [open, setOpen] = useState<{ entry: EntryView; edit: boolean } | null>(null);

  const epoch = useCalendarStore((s) => s.epoch);
  const pending = useCalendarStore((s) => s.pending);
  const error = useCalendarStore((s) => s.error);

  // Fresh server data (after router.refresh or a revalidated action) replaces its window of the cache.
  const lastSeed = useRef(seed);
  useEffect(() => {
    if (lastSeed.current === seed) return;
    lastSeed.current = seed;
    store.getState().seed(seed);
  }, [seed, store]);

  // Keep the cache warm around whatever is on screen: the month and its neighbours, plus the year's activity.
  const anchor = `${monthKey(date)}-01`;
  const year = yearOf(date);
  useEffect(() => {
    const state = store.getState();
    void state.loadMonths(monthsAround(anchor, 1));
    void state.loadYears(view === 'year' ? [year - 1, year, year + 1] : [year]);
  }, [store, anchor, year, view, epoch]);

  // Mirror the state into the address bar (no navigation, no history entries) so reload and back work.
  useEffect(() => {
    const params = new URLSearchParams({ date });
    if (view !== DEFAULT_CALENDAR_VIEW) params.set('view', view);
    if (moduleFilter) params.set('module', moduleFilter);
    const next = `/dashboard?${params}`;
    if (next !== `${window.location.pathname}${window.location.search}`) window.history.replaceState(null, '', next);
  }, [date, view, moduleFilter]);

  const title = useMemo(() => viewTitle(view, date), [view, date]);
  // 2020-2035, widened if the URL points at a year outside that range so the current year is always listed.
  const yearOptions = useMemo<SelectOption[]>(() => {
    const low = Math.min(CALENDAR_MIN_YEAR, year);
    const high = Math.max(CALENDAR_MAX_YEAR, year);
    return Array.from({ length: high - low + 1 }, (_, i) => ({ value: String(low + i), label: String(low + i) }));
  }, [year]);

  function shift(direction: 1 | -1) {
    setDate((current) => {
      switch (view) {
        case 'day':
          return addDays(current, direction);
        case 'week':
          return addDays(current, 7 * direction);
        case 'month':
          return addMonths(current, direction);
        case 'year':
          return addYears(current, direction);
      }
    });
  }

  function jump(nextYear: number, nextMonth: number) {
    setDate((current) => isoFrom(nextYear, nextMonth, Math.min(dayOf(current), daysInMonth(nextYear, nextMonth))));
  }

  const viewProps: ViewProps = {
    date,
    today,
    moduleFilter,
    timeZone,
    isOfficial,
    showAuthors,
    onPick: (nextDate, nextView) => {
      setDate(nextDate);
      if (nextView) setView(nextView);
    },
    onOpen: (entry, edit) => setOpen({ entry, edit }),
  };

  return (
    <div className="space-y-5">
      <header className={cn(surfaceCard, 'space-y-4 p-4 sm:p-6')}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              {title.primary}
              {title.secondary && <span className="ml-2 font-normal text-zinc-400">{title.secondary}</span>}
            </h1>
            <p className="mt-1 flex items-center gap-2 text-sm text-zinc-400">
              <span>{workspaceLabel}</span>
              {pending > 0 && (
                <span role="status" aria-label="Loading entries" className="size-1.5 animate-pulse rounded-full bg-primary" />
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              aria-label="Month"
              size="sm"
              className="w-36"
              value={String(monthOf(date))}
              options={MONTH_OPTIONS}
              onChange={(next) => jump(year, Number(next))}
            />
            <Select
              aria-label="Year"
              size="sm"
              className="w-28"
              menuMinWidth={112}
              value={String(year)}
              options={yearOptions}
              onChange={(next) => jump(Number(next), monthOf(date))}
            />

            <div className="inline-flex items-center rounded-full border border-white/[0.06] bg-white/[0.06] p-1">
              <StepButton label={`Previous ${view}`} direction="prev" onClick={() => shift(-1)} />
              <button
                type="button"
                onClick={() => setDate(today)}
                className={cn('h-11 rounded-full px-4 text-sm font-medium text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 sm:h-8 sm:px-3', pressable)}
              >
                Today
              </button>
              <StepButton label={`Next ${view}`} direction="next" onClick={() => shift(1)} />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <SegmentedControl label="Calendar view" options={VIEW_OPTIONS} value={view} onChange={setView} className="w-full sm:w-auto" />

          {isOfficial && knownModules.length > 0 && (
            <nav aria-label="Filter by module" className="flex flex-wrap items-center gap-2 text-sm">
              {[undefined, ...knownModules].map((name) => {
                const active = name === moduleFilter;
                return (
                  <button
                    key={name ?? 'all'}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setModuleFilter(name)}
                    className={cn(
                      'inline-flex min-h-11 items-center rounded-full border px-4 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 sm:min-h-0 sm:px-3',
                      pressable,
                      active
                        ? 'border-primary/50 bg-primary/15 text-white'
                        : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.09]',
                    )}
                  >
                    {name ?? 'All modules'}
                  </button>
                );
              })}
            </nav>
          )}

          <Link href={`/journal/new?date=${date}`} prefetch={true} className={cn(buttonStyles('primary'), 'ml-auto')}>
            New entry
          </Link>
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <span>{error}</span>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              store.getState().retry();
              router.refresh();
            }}
          >
            Try again
          </Button>
        </div>
      )}

      <section key={view} aria-label={`${title.primary} ${title.secondary}`.trim()} className="animate-fade">
        {view === 'day' && <DayView {...viewProps} />}
        {view === 'week' && <WeekView {...viewProps} />}
        {view === 'month' && <MonthView {...viewProps} />}
        {view === 'year' && <YearView {...viewProps} />}
      </section>

      {open && (
        <EntryModal
          entry={open.entry}
          startInEditMode={open.edit}
          knownModules={knownModules}
          onClose={() => setOpen(null)}
          onMutated={() => store.getState().invalidate()}
        />
      )}
    </div>
  );
}

function StepButton({ label, direction, onClick }: { label: string; direction: 'prev' | 'next'; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn('inline-flex size-11 items-center justify-center rounded-full text-zinc-300 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 sm:size-8', pressable)}
    >
      <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d={direction === 'prev' ? 'M12 5l-5 5 5 5' : 'M8 5l5 5-5 5'} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
