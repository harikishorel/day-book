'use client';

import { useMemo } from 'react';
import { DayDots, ScopeLegend, type ViewProps } from '@/components/calendar/shared';
import { dayChipStyles, pressable, surfaceCard } from '@/components/ui';
import { WEEKDAY_NARROW, WEEKDAY_SHORT, effectiveCounts, entryCountLabel, monthGrid, monthKey } from '@/lib/calendar';
import { cn, dayOfMonth, formatLongDate } from '@/lib/utils';
import { useCalendarStore } from '@/stores/calendar-store';

/** The classic 42-cell grid. Empty days stay quiet; days with entries glow. */
export function MonthView({ date, today, moduleFilter, onPick }: ViewProps) {
  const summaries = useCalendarStore((s) => s.summaries);
  const month = monthKey(date);
  const loaded = useCalendarStore((s) => Boolean(s.loadedMonths[month]));
  const cells = useMemo(() => monthGrid(`${month}-01`), [month]);

  return (
    <div className={cn(surfaceCard, 'space-y-3 p-2 sm:space-y-4 sm:p-5')} aria-busy={!loaded}>
      {/* S M T W T F S on phones, Sun Mon Tue ... from 640px. */}
      <div className="grid grid-cols-7 gap-0.5 text-center text-xs font-medium text-zinc-400 sm:gap-1.5">
        {WEEKDAY_SHORT.map((label, index) => (
          <span key={label}>
            <span aria-hidden="true" className="sm:hidden">{WEEKDAY_NARROW[index]}</span>
            <span className="sr-only sm:not-sr-only">{label}</span>
          </span>
        ))}
      </div>

      <div className={cn('grid grid-cols-7 gap-0.5 sm:gap-1.5', !loaded && 'opacity-60')}>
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
                'flex min-h-16 flex-col items-center justify-between rounded-2xl p-1.5 hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 sm:min-h-24 sm:items-start sm:p-3',
                pressable,
                glow,
                day === date && 'bg-white/[0.05]',
              )}
            >
              <span className={dayChipStyles({ size: 'md', isSelected: day === date, isToday: day === today, muted: !inMonth })}>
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
