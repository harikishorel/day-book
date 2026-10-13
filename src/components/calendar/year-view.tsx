'use client';

import { useMemo } from 'react';
import { DayDots, ScopeLegend, type ViewProps } from '@/components/calendar/shared';
import { dayChipStyles, pressable, surfaceCard } from '@/components/ui';
import {
  MONTH_NAMES,
  WEEKDAY_NARROW,
  effectiveCounts,
  entryCountLabel,
  isoFrom,
  miniMonthGrid,
  monthOf,
  yearOf,
} from '@/lib/calendar';
import { cn, dayOfMonth, formatLongDate } from '@/lib/utils';
import { useCalendarStore } from '@/stores/calendar-store';

/** Twelve micro-months. Dot brightness shows how busy each day was. */
export function YearView({ date, today, moduleFilter, onPick }: ViewProps) {
  const year = yearOf(date);
  const summaries = useCalendarStore((s) => s.summaries);
  const loaded = useCalendarStore((s) => Boolean(s.loadedYears[String(year)]));
  const months = useMemo(
    () => Array.from({ length: 12 }, (_, i) => ({ month: i + 1, cells: miniMonthGrid(year, i + 1) })),
    [year],
  );

  const { total, activeDays } = useMemo(() => {
    let count = 0;
    let days = 0;
    const prefix = `${year}-`;
    for (const [key, summary] of Object.entries(summaries)) {
      if (!key.startsWith(prefix)) continue;
      const { personal, official } = effectiveCounts(summary, moduleFilter);
      if (personal + official > 0) {
        count += personal + official;
        days += 1;
      }
    }
    return { total: count, activeDays: days };
  }, [summaries, year, moduleFilter]);

  return (
    <div className={cn(surfaceCard, 'space-y-4 p-2.5 sm:space-y-5 sm:p-6')} aria-busy={!loaded}>
      <div className={cn('grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4', !loaded && 'opacity-60')}>
        {months.map(({ month, cells }) => {
          const isCurrentMonth = isoFrom(year, month, 1).slice(0, 7) === today.slice(0, 7);
          return (
            <section key={month} aria-label={MONTH_NAMES[month - 1]} className="relative rounded-3xl border border-white/[0.06] bg-white/[0.02] p-2 sm:p-3">
              {/* On phones the day numbers are far smaller than a fingertip, so the whole card opens that month.
                  The title button below is the accessible equivalent, hence this one is hidden from assistive tech. */}
              <button
                type="button"
                tabIndex={-1}
                aria-hidden="true"
                onClick={() => onPick(monthOf(date) === month ? date : isoFrom(year, month, 1), 'month')}
                className="absolute inset-0 z-10 rounded-3xl active:bg-white/[0.04] sm:hidden"
              />
              <button
                type="button"
                onClick={() => onPick(monthOf(date) === month ? date : isoFrom(year, month, 1), 'month')}
                className={cn(
                  'mb-2 rounded-full px-2 py-0.5 text-sm font-semibold tracking-tight hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40',
                  pressable,
                  isCurrentMonth ? 'text-primary' : 'text-white',
                )}
              >
                {MONTH_NAMES[month - 1]}
              </button>

              <div className="grid grid-cols-7 text-center text-[9px] font-medium text-zinc-500">
                {WEEKDAY_NARROW.map((label, i) => (
                  <span key={i}>{label}</span>
                ))}
              </div>

              <div className="mt-1 grid grid-cols-7 gap-y-0.5">
                {cells.map((day, i) => {
                  if (!day) return <span key={i} />;
                  const summary = summaries[day];
                  const { personal, official } = effectiveCounts(summary, moduleFilter);
                  return (
                    <div key={day} className="flex h-9 flex-col items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => onPick(day, 'day')}
                        aria-label={`${formatLongDate(day)}, ${entryCountLabel(personal + official)}`}
                        aria-current={day === today ? 'date' : undefined}
                        className={dayChipStyles({ size: 'sm', isSelected: day === date, isToday: day === today, interactive: true })}
                      >
                        {dayOfMonth(day)}
                      </button>
                      <span className="flex h-1.5 items-center" aria-hidden="true">
                        <DayDots summary={summary} moduleFilter={moduleFilter} size="sm" />
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <ScopeLegend />
        <p className="text-xs text-zinc-400 tabular-nums">
          {loaded ? `${entryCountLabel(total)} across ${activeDays} ${activeDays === 1 ? 'day' : 'days'} in ${year}` : 'Loading the year…'}
        </p>
      </div>
    </div>
  );
}
