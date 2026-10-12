'use client';

import { EntryChips } from '@/components/entry-chips';
import { Markdown } from '@/components/markdown';
import { GlowDot } from '@/components/calendar/shared';
import { Button } from '@/components/ui';
import { formatClock, plainPreview, zonedHourMinute } from '@/lib/calendar';
import type { EntryView } from '@/lib/types';
import { cn } from '@/lib/utils';

const isLong = (content: string) => content.length > 700 || content.split('\n').length > 14;

export function EntryCard({
  entry,
  variant = 'full',
  timeZone,
  showAuthor,
  onOpen,
}: {
  entry: EntryView;
  variant?: 'full' | 'compact';
  timeZone: string;
  showAuthor?: boolean;
  onOpen: (entry: EntryView, edit: boolean) => void;
}) {
  const { hour, minute } = zonedHourMinute(entry.createdAt, timeZone);
  const time = formatClock(hour, minute);

  if (variant === 'compact') {
    return (
      <button
        type="button"
        onClick={() => onOpen(entry, false)}
        className="block w-full rounded-2xl border border-white/[0.06] bg-white/[0.04] p-3 text-left transition-[color,background-color,border-color,box-shadow,scale,filter] duration-150 ease-out hover:bg-white/[0.08] active:scale-[0.98]"
      >
        <span className="flex items-center gap-2 text-[11px] text-zinc-400">
          <GlowDot scope={entry.scope} level={3} size="sm" />
          <span className="tabular-nums">{time}</span>
          {entry.moduleName && <span className="truncate">{entry.moduleName}</span>}
        </span>
        <span className="mt-1.5 line-clamp-3 block text-sm leading-snug text-zinc-100">{plainPreview(entry.content, 220)}</span>
      </button>
    );
  }

  const long = isLong(entry.content);
  return (
    <article className="relative overflow-hidden rounded-3xl border border-white/[0.06] bg-white/[0.04] p-4 pl-5 sm:p-5 sm:pl-6">
      <span
        aria-hidden="true"
        className={cn('absolute inset-y-0 left-0 w-1', entry.scope === 'OFFICIAL' ? 'bg-amber-400/80' : 'bg-cyan-400/80')}
      />
      <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <EntryChips entry={entry} />
        <p className="text-sm text-zinc-400">
          {showAuthor && !entry.isMine && <span>{entry.authorName}, </span>}
          <span className="tabular-nums">{time}</span>
        </p>
      </header>

      <div className={cn('relative', long && 'max-h-60 overflow-hidden')}>
        <Markdown size="sm">{entry.content}</Markdown>
        {long && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-[#0d1411] to-transparent" />}
      </div>

      <footer className="mt-3 flex gap-2">
        <Button variant="outline" size="sm" onClick={() => onOpen(entry, false)}>
          {long ? 'Read in full' : 'Open'}
        </Button>
        {entry.isMine && (
          <Button variant="ghost" size="sm" onClick={() => onOpen(entry, true)}>
            Edit
          </Button>
        )}
      </footer>
    </article>
  );
}
