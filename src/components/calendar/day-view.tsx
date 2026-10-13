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
      {/* A slim banner on phones and tablets; the tall sidebar card from 1024px. */}
      <aside className={cn(surfaceCard, 'flex items-center gap-4 p-4 lg:sticky lg:top-24 lg:block lg:self-start lg:p-5')}>
        <p className="text-4xl font-semibold leading-none tracking-tight text-white tabular-nums lg:text-6xl">{dayOfMonth(date)}</p>
        <div className="min-w-0 lg:contents">
          <p className="text-base font-medium text-white lg:mt-3 lg:text-lg">{weekdayLong(date)}</p>
          <p className="text-sm text-zinc-400 lg:text-base">{monthYear(date)}</p>
        </div>
        <p className="ml-auto shrink-0 text-sm text-zinc-400 lg:ml-0 lg:mt-3">{entryCountLabel(entries.length)}</p>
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
              <li key={hour} className="sm:grid sm:grid-cols-[4.5rem_1fr] sm:gap-x-4">
                {/* Phones: the hour is a small heading above its cards, so the cards get the full width. */}
                <p className="pb-2 text-xs font-medium text-zinc-400 tabular-nums sm:pb-0 sm:pt-1 sm:text-right">{formatHourLabel(hour)}</p>
                <div className="relative min-w-0 space-y-3 sm:border-l sm:border-white/10 sm:pl-5">
                  <span className="absolute -left-[4px] top-2 hidden sm:block">
                    <GlowDot scope={(list[0] as EntryView).scope} level={3} />
                  </span>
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
