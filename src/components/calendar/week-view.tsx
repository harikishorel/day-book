'use client';

import { useMemo } from 'react';
import { EntryCard } from '@/components/calendar/entry-card';
import { QuickCapture } from '@/components/calendar/quick-capture';
import type { ViewProps } from '@/components/calendar/shared';
import { glassCard } from '@/components/ui';
import { filterByModule, monthKey, weekDays } from '@/lib/calendar';
import type { EntryView } from '@/lib/types';
import { cn, dayOfMonth, weekdayShort } from '@/lib/utils';
import { useCalendarStore } from '@/stores/calendar-store';

const NONE: EntryView[] = [];

/** Seven day columns. Scrolls sideways on small screens, fills the row from lg up. */
export function WeekView({ date, today, moduleFilter, timeZone, isOfficial, showAuthors, onPick, onOpen }: ViewProps) {
  const days = useMemo(() => weekDays(date), [date]);

  return (
    <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-7 lg:overflow-visible lg:px-0 lg:pb-0">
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
        glassCard,
        'flex w-[78vw] max-w-72 shrink-0 snap-start flex-col gap-3 p-3 lg:w-auto lg:max-w-none lg:min-w-0',
        isSelected && 'border-white/25',
      )}
    >
      <button
        type="button"
        onClick={() => onPick(day, 'day')}
        aria-label={`Open ${weekdayShort(day)} ${dayOfMonth(day)}`}
        className="flex items-center gap-2 rounded-2xl p-1 text-left transition-all hover:bg-white/[0.06] active:scale-[0.98]"
      >
        <span
          className={cn(
            'inline-flex size-9 items-center justify-center rounded-full text-lg font-semibold tabular-nums',
            isToday ? 'bg-primary text-primary-foreground' : 'text-white',
          )}
        >
          {dayOfMonth(day)}
        </span>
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
