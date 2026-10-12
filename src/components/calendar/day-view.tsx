'use client';

import { useMemo } from 'react';
import { EntryCard } from '@/components/calendar/entry-card';
import { QuickCapture } from '@/components/calendar/quick-capture';
import { EntrySkeleton, GlowDot, type ViewProps } from '@/components/calendar/shared';
import { surfaceCard } from '@/components/ui';
import { entryCountLabel, filterByModule, formatHourLabel, monthKey, zonedHourMinute } from '@/lib/calendar';
import type { EntryView } from '@/lib/types';
import { cn, dayOfMonth, monthYear, weekdayLong } from '@/lib/utils';
import { useCalendarStore } from '@/stores/calendar-store';

const NONE: EntryView[] = [];

/** One date, laid out chronologically by the hour each entry was written. */
export function DayView({ date, moduleFilter, timeZone, isOfficial, showAuthors, onOpen }: ViewProps) {
  const dayEntries = useCalendarStore((s) => s.entries[date]);
  const loaded = useCalendarStore((s) => Boolean(s.loadedMonths[monthKey(date)]));

  const entries = useMemo(() => filterByModule(dayEntries ?? NONE, moduleFilter), [dayEntries, moduleFilter]);

  const hours = useMemo(() => {
    const groups = new Map<number, EntryView[]>();
    for (const entry of entries) {
      const { hour } = zonedHourMinute(entry.createdAt, timeZone);
      const bucket = groups.get(hour);
      if (bucket) bucket.push(entry);
      else groups.set(hour, [entry]);
    }
    return [...groups.entries()].sort((a, b) => a[0] - b[0]);
  }, [entries, timeZone]);

  return (
    <div className="grid gap-6 lg:grid-cols-[11rem_1fr] lg:gap-8">
      <aside className={cn(surfaceCard, 'p-5 lg:sticky lg:top-24 lg:self-start')}>
        <p className="text-6xl font-semibold leading-none tracking-tight text-white tabular-nums">{dayOfMonth(date)}</p>
        <p className="mt-3 text-lg font-medium text-white">{weekdayLong(date)}</p>
        <p className="text-zinc-400">{monthYear(date)}</p>
        <p className="mt-3 text-sm text-zinc-400">{entryCountLabel(entries.length)}</p>
      </aside>

      <div className="min-w-0 space-y-6">
        <QuickCapture date={date} moduleFilter={moduleFilter} isOfficial={isOfficial} />

        {!loaded && entries.length === 0 ? (
          <EntrySkeleton />
        ) : entries.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/[0.12] bg-white/[0.02] p-8">
            <h2 className="text-lg font-semibold text-white">Nothing logged for {weekdayLong(date)}</h2>
            <p className="mt-1 max-w-md text-zinc-400">
              {isOfficial
                ? 'Log what you worked on, tagged with a module, so it can be summarized later.'
                : 'Write down what happened or how it felt. Entries here are visible only to you.'}
            </p>
          </div>
        ) : (
          <ol aria-label="Entries by hour" className="space-y-6">
            {hours.map(([hour, list]) => (
              <li key={hour} className="grid grid-cols-[3.5rem_1fr] gap-x-4 sm:grid-cols-[4.5rem_1fr]">
                <p className="pt-1 text-right text-xs font-medium text-zinc-400 tabular-nums">{formatHourLabel(hour)}</p>
                <div className="relative space-y-3 border-l border-white/10 pl-5">
                  <GlowDot scope={(list[0] as EntryView).scope} level={3} className="absolute -left-[4px] top-2" />
                  {list.map((entry) => (
                    <EntryCard key={entry.id} entry={entry} timeZone={timeZone} showAuthor={showAuthors} onOpen={onOpen} />
                  ))}
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
