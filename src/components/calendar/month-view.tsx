'use client';

import { useMemo } from 'react';
import { DayDots, ScopeLegend, type ViewProps } from '@/components/calendar/shared';
import { glassCard } from '@/components/ui';
import { WEEKDAY_SHORT, effectiveCounts, entryCountLabel, monthGrid, monthKey } from '@/lib/calendar';
import { cn, dayOfMonth, formatLongDate } from '@/lib/utils';
import { useCalendarStore } from '@/stores/calendar-store';

/** The classic 42-cell grid. Empty days stay quiet; days with entries glow. */
export function MonthView({ date, today, moduleFilter, onPick }: ViewProps) {
  const summaries = useCalendarStore((s) => s.summaries);
  const month = monthKey(date);
  const loaded = useCalendarStore((s) => Boolean(s.loadedMonths[month]));
  const cells = useMemo(() => monthGrid(`${month}-01`), [month]);

  return (
    <div className={cn(glassCard, 'space-y-4 p-3 sm:p-5')} aria-busy={!loaded}>
      <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-medium text-zinc-400">
        {WEEKDAY_SHORT.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>

      <div className={cn('grid grid-cols-7 gap-1.5 transition-opacity', !loaded && 'opacity-60')}>
        {cells.map((day) => {
          const summary = summaries[day];
          const { personal, official } = effectiveCounts(summary, moduleFilter);
          const total = personal + official;
          const inMonth = monthKey(day) === month;
          const glow =
            official > 0
              ? 'shadow-[inset_0_-16px_20px_-16px_rgba(251,191,36,0.28)]'
              : personal > 0
                ? 'shadow-[inset_0_-16px_20px_-16px_rgba(34,211,238,0.28)]'
                : '';

          return (
            <button
              key={day}
              type="button"
              onClick={() => onPick(day, 'day')}
              aria-label={`${formatLongDate(day)}, ${entryCountLabel(total)}`}
              aria-current={day === today ? 'date' : undefined}
              className={cn(
                'flex min-h-16 flex-col items-center justify-between rounded-2xl border border-transparent p-1.5 transition-all duration-200 hover:bg-white/[0.07] active:scale-[0.98] sm:min-h-24 sm:items-start sm:p-3',
                glow,
                day === date && 'border-white/25 bg-white/[0.07]',
                inMonth ? 'text-white' : 'text-zinc-600',
              )}
            >
              <span
                className={cn(
                  'inline-flex size-7 items-center justify-center rounded-full text-sm font-medium tabular-nums',
                  day === today && 'bg-primary text-primary-foreground',
                )}
              >
                {dayOfMonth(day)}
              </span>
              <span className="flex h-2 items-center sm:w-full sm:justify-start">
                <DayDots summary={summary} moduleFilter={moduleFilter} />
              </span>
            </button>
          );
        })}
      </div>

      <ScopeLegend />
    </div>
  );
}
