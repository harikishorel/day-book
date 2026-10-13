'use client';

import { useState, useTransition, type KeyboardEvent } from 'react';
import { quickCreateEntry } from '@/app/(protected)/dashboard/actions';
import { buttonStyles } from '@/components/ui';
import { useCalendarStoreApi } from '@/stores/calendar-store';
import { cn } from '@/lib/utils';

/**
 * Writes a note for one date without leaving the calendar. The saved entry goes straight into the
 * client cache, so it appears before any refetch.
 */
export function QuickCapture({
  date,
  moduleFilter,
  isOfficial,
  variant = 'full',
}: {
  date: string;
  moduleFilter?: string;
  isOfficial: boolean;
  variant?: 'full' | 'compact';
}) {
  const store = useCalendarStoreApi();
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const compact = variant === 'compact';

  function submit() {
    const content = text.trim();
    if (!content || pending) return;
    setError(null);
    startTransition(async () => {
      const result = await quickCreateEntry({ entryDate: date, content, moduleName: isOfficial ? moduleFilter : undefined });
      if (result.entry) {
        store.getState().upsertEntry(result.entry);
        setText('');
      } else {
        setError(result.error ?? 'The entry could not be saved.');
      }
    });
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.nativeEvent.isComposing || event.key !== 'Enter') return;
    // Compact: Enter saves, Shift+Enter adds a line. Full: Ctrl or Cmd + Enter saves.
    if (compact ? !event.shiftKey : event.metaKey || event.ctrlKey) {
      event.preventDefault();
      submit();
    }
  }

  return (
    <div className="space-y-1.5">
      <div
        className={cn(
          'flex items-end gap-2 border border-white/10 bg-white/[0.05] transition-colors focus-within:border-primary/60 focus-within:ring-4 focus-within:ring-primary/15',
          compact ? 'rounded-3xl p-1.5 pl-3' : 'rounded-3xl p-2 pl-4',
        )}
      >
        <textarea
          aria-label={compact ? `Add a note for ${date}` : 'Quick note'}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={onKeyDown}
          rows={compact ? 1 : 2}
          maxLength={20_000}
          placeholder={compact ? 'Add a note…' : 'Capture something for this day…  Ctrl or Cmd + Enter to save'}
          className={cn(
            'min-w-0 flex-1 resize-none bg-transparent text-white placeholder:text-zinc-500 focus:outline-none',
            compact ? 'py-2 text-base sm:py-1.5 sm:text-sm' : 'py-2 text-base',
          )}
        />
        {compact ? (
          <button
            type="button"
            onClick={submit}
            disabled={pending || !text.trim()}
            aria-label="Save note"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground sm:size-8 transition-[color,background-color,border-color,box-shadow,scale,filter] duration-150 ease-out hover:brightness-110 active:scale-[0.98] disabled:opacity-40"
          >
            {pending ? (
              <span className="size-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
            ) : (
              <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M10 4v12M4 10h12" strokeLinecap="round" />
              </svg>
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={submit}
            disabled={pending || !text.trim()}
            className={buttonStyles('primary', 'sm')}
          >
            {pending ? 'Saving…' : 'Add note'}
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="px-3 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
