'use client';

import { useMemo } from 'react';
import { DayDots, ScopeLegend, type ViewProps } from '@/components/calendar/shared';
import { glassCard } from '@/components/ui';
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
    <div className={cn(glassCard, 'space-y-5 p-4 sm:p-6')} aria-busy={!loaded}>
      <div className={cn('grid grid-cols-2 gap-3 transition-opacity sm:grid-cols-3 sm:gap-4 lg:grid-cols-4', !loaded && 'opacity-60')}>
        {months.map(({ month, cells }) => {
          const isCurrentMonth = isoFrom(year, month, 1).slice(0, 7) === today.slice(0, 7);
          return (
            <section key={month} aria-label={MONTH_NAMES[month - 1]} className="rounded-3xl border border-white/[0.06] bg-white/[0.02] p-3">
              <button
                type="button"
                onClick={() => onPick(monthOf(date) === month ? date : isoFrom(year, month, 1), 'month')}
                className={cn(
                  'mb-2 rounded-full px-2 py-0.5 text-sm font-semibold tracking-tight transition-all hover:bg-white/[0.08] active:scale-[0.98]',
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
                    <button
                      key={day}
                      type="button"
                      onClick={() => onPick(day, 'day')}
                      aria-label={`${formatLongDate(day)}, ${entryCountLabel(personal + official)}`}
                      aria-current={day === today ? 'date' : undefined}
                      className={cn(
                        'relative flex aspect-square items-start justify-center rounded-full pt-[3px] text-[10px] tabular-nums transition-colors hover:bg-white/[0.1]',
                        day === today ? 'bg-primary font-semibold text-primary-foreground' : 'text-zinc-300',
                        day === date && day !== today && 'ring-1 ring-white/30',
                      )}
                    >
                      {dayOfMonth(day)}
                      <span className="absolute inset-x-0 bottom-[2px] flex justify-center">
                        <DayDots summary={summary} moduleFilter={moduleFilter} size="sm" />
                      </span>
                    </button>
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
