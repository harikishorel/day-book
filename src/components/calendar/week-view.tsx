'use client';

import { useMemo } from 'react';
import { EntryCard } from '@/components/calendar/entry-card';
import { QuickCapture } from '@/components/calendar/quick-capture';
import type { ViewProps } from '@/components/calendar/shared';
import { dayChipStyles, pressable, surfaceCard } from '@/components/ui';
import { filterByModule, monthKey, weekDays } from '@/lib/calendar';
import type { EntryView } from '@/lib/types';
import { cn, dayOfMonth, weekdayShort } from '@/lib/utils';
import { useCalendarStore } from '@/stores/calendar-store';

const NONE: EntryView[] = [];

/** The seven days as cards: stacked on phones, 2 / 4 columns on tablets, a single row of 7 from 1024px. Never scrolls sideways. */
export function WeekView({ date, today, moduleFilter, timeZone, isOfficial, showAuthors, onPick, onOpen }: ViewProps) {
  const days = useMemo(() => weekDays(date), [date]);

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7">
      {days.map((day) => (
        <WeekColumn
          key={day}
          day={day}
          isToday={day === today}
          isSelected={day === date}
          moduleFilter={moduleFilter}
          timeZone={timeZone}
          isOfficial={isOfficial}
          showAuthors={showAuthors}
          onPick={onPick}
          onOpen={onOpen}
        />
      ))}
    </div>
  );
}

function WeekColumn({
  day,
  isToday,
  isSelected,
  moduleFilter,
  timeZone,
  isOfficial,
  onPick,
  onOpen,
}: {
  day: string;
  isToday: boolean;
  isSelected: boolean;
  moduleFilter?: string;
  timeZone: string;
  isOfficial: boolean;
  showAuthors: boolean;
  onPick: ViewProps['onPick'];
  onOpen: ViewProps['onOpen'];
}) {
  const dayEntries = useCalendarStore((s) => s.entries[day]);
  const loaded = useCalendarStore((s) => Boolean(s.loadedMonths[monthKey(day)]));
  const entries = useMemo(() => filterByModule(dayEntries ?? NONE, moduleFilter), [dayEntries, moduleFilter]);

  return (
    <section
      aria-label={`${weekdayShort(day)} ${dayOfMonth(day)}`}
      className={cn(
        surfaceCard,
        'flex min-w-0 flex-col gap-3 p-3',
        isSelected && 'border-white/25',
      )}
    >
      <button
        type="button"
        onClick={() => onPick(day, 'day')}
        aria-label={`Open ${weekdayShort(day)} ${dayOfMonth(day)}`}
        className={cn('flex items-center gap-2 rounded-2xl p-1 text-left hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40', pressable)}
      >
        <span className={cn(dayChipStyles({ size: 'lg', isSelected, isToday }), 'text-base')}>{dayOfMonth(day)}</span>
        <span className="text-sm text-zinc-400">{weekdayShort(day)}</span>
      </button>

      <ul className={cn('flex-1 space-y-2', !loaded && 'animate-pulse')} aria-busy={!loaded}>
        {entries.map((entry) => (
          <li key={entry.id}>
            <EntryCard entry={entry} variant="compact" timeZone={timeZone} onOpen={onOpen} />
          </li>
        ))}
        {loaded && entries.length === 0 && <li className="px-1 py-2 text-xs text-zinc-500">Nothing yet</li>}
      </ul>

      <QuickCapture date={day} moduleFilter={moduleFilter} isOfficial={isOfficial} variant="compact" />
    </section>
  );
}
