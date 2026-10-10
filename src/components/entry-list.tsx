'use client';

import { useState } from 'react';
import { EntryChips } from '@/components/entry-chips';
import { EntryModal } from '@/components/entry-modal';
import { Markdown } from '@/components/markdown';
import { StaggerList } from '@/components/stagger-list';
import { Button } from '@/components/ui';
import type { EntryView } from '@/lib/types';
import { cn } from '@/lib/utils';

const isLong = (content: string) => content.length > 700 || content.split('\n').length > 14;

export function EntryList({
  entries,
  revealKey,
  showAuthors,
  knownModules,
}: {
  entries: EntryView[];
  revealKey: string;
  showAuthors: boolean;
  knownModules: string[];
}) {
  const [open, setOpen] = useState<{ entry: EntryView; edit: boolean } | null>(null);

  return (
    <>
      <StaggerList revealKey={revealKey} className="space-y-4">
        {entries.map((entry) => {
          const long = isLong(entry.content);
          return (
            <article
              key={entry.id}
              data-reveal
              className={cn(
                'rounded-sm border border-border border-l-4 bg-card p-4 sm:p-5',
                entry.scope === 'OFFICIAL' ? 'border-l-primary' : 'border-l-border',
              )}
            >
              <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <EntryChips entry={entry} />
                <p className="text-sm text-muted-foreground">
                  {showAuthors && !entry.isMine && <span>{entry.authorName}, </span>}
                  <time dateTime={entry.createdAt} suppressHydrationWarning>
                    {new Date(entry.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                  </time>
                </p>
              </header>

              <div className={cn('relative', long && 'max-h-60 overflow-hidden')}>
                <Markdown size="sm">{entry.content}</Markdown>
                {long && (
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-card to-transparent" />
                )}
              </div>

              <footer className="mt-3 flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setOpen({ entry, edit: false })}>
                  {long ? 'Read in full' : 'Open'}
                </Button>
                {entry.isMine && (
                  <Button variant="ghost" size="sm" onClick={() => setOpen({ entry, edit: true })}>
                    Edit
                  </Button>
                )}
              </footer>
            </article>
          );
        })}
      </StaggerList>

      {open && (
        <EntryModal
          entry={open.entry}
          startInEditMode={open.edit}
          knownModules={knownModules}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  );
}
