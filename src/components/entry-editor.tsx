'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { createEntry } from '@/app/(protected)/journal/actions';
import { Markdown } from '@/components/markdown';
import { SubmitButton } from '@/components/submit-button';
import { FieldError, FormNotice, inputStyles, labelStyles } from '@/components/ui';
import type { ActionState } from '@/lib/action-state';
import type { Workspace } from '@/lib/types';
import { cn, formatNumber } from '@/lib/utils';

type Props = {
  workspaces: Workspace[];
  defaultWorkspaceId: string;
  defaultDate: string;
  moduleSuggestions: string[];
};

export function EntryEditor({ workspaces, defaultWorkspaceId, defaultDate, moduleSuggestions }: Props) {
  const [state, formAction] = useActionState<ActionState, FormData>(createEntry, {});
  const [workspaceId, setWorkspaceId] = useState(defaultWorkspaceId);
  const [date, setDate] = useState(defaultDate);
  const [content, setContent] = useState('');
  const [mode, setMode] = useState<'write' | 'preview'>('write');
  const formRef = useRef<HTMLFormElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const workspace = workspaces.find((w) => w.id === workspaceId) ?? workspaces[0];
  const isOfficial = workspace?.kind === 'OFFICIAL';

  // Grow the textarea with its content so the page, not a scrollbar, does the scrolling.
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(el.scrollHeight, 320)}px`;
  }, [content, mode]);

  return (
    <form ref={formRef} action={formAction} className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <label htmlFor="entry-date" className={labelStyles}>
            Date
          </label>
          <input
            id="entry-date"
            name="entryDate"
            type="date"
            required
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className={cn(inputStyles, 'w-44')}
          />
        </div>

        <div className="min-w-48 flex-1 sm:flex-none">
          <label htmlFor="entry-workspace" className={labelStyles}>
            Workspace
          </label>
          <select
            id="entry-workspace"
            name="workspaceId"
            value={workspaceId}
            onChange={(event) => setWorkspaceId(event.target.value)}
            className={cn(inputStyles, 'sm:w-64')}
          >
            {workspaces.map((w) => (
              <option key={w.id} value={w.id}>
                {w.kind === 'PERSONAL' ? '👤 Personal Workspace' : `🏢 ${w.label}`}
              </option>
            ))}
          </select>
        </div>

        {isOfficial && (
          <div className="min-w-44 flex-1 sm:flex-none">
            <label htmlFor="entry-module" className={labelStyles}>
              Module <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <input
              id="entry-module"
              name="moduleName"
              list="module-options"
              maxLength={100}
              placeholder="Frontend, Backend, DevOps…"
              className={cn(inputStyles, 'sm:w-56')}
            />
            <datalist id="module-options">
              {moduleSuggestions.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </div>
        )}

        <div role="tablist" aria-label="Editor mode" className="ml-auto inline-flex rounded-md border border-border bg-card p-0.5">
          {(['write', 'preview'] as const).map((value) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={mode === value}
              onClick={() => setMode(value)}
              className={cn(
                'rounded px-3 py-1.5 text-sm capitalize transition-colors',
                mode === value ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {value}
            </button>
          ))}
        </div>
      </div>
      <FieldError>{state.fieldErrors?.entryDate ?? state.fieldErrors?.moduleName}</FieldError>

      {/* The textarea is unmounted in preview mode, so the submitted value lives in a hidden input. */}
      <input type="hidden" name="content" value={content} />

      {mode === 'write' ? (
        <textarea
          ref={textareaRef}
          aria-label="Entry (Markdown)"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          onKeyDown={(event) => {
            if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
              event.preventDefault();
              formRef.current?.requestSubmit();
            }
          }}
          placeholder="What happened today? Markdown works: **bold**, lists, `code`, [links](https://example.com)."
          autoFocus
          className="block w-full resize-none rounded-lg border border-border bg-card px-5 py-4 font-serif text-lg leading-relaxed placeholder:text-muted-foreground"
        />
      ) : (
        <div className="min-h-80 rounded-lg border border-border bg-card px-5 py-4">
          {content.trim() ? (
            <Markdown>{content}</Markdown>
          ) : (
            <p className="text-muted-foreground">Nothing to preview yet.</p>
          )}
        </div>
      )}
      <FieldError>{state.fieldErrors?.content}</FieldError>
      <FormNotice tone="error">{state.error ?? state.fieldErrors?.workspaceId}</FormNotice>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {formatNumber(content.length)} characters. Press Ctrl or Cmd + Enter to save.
        </p>
        <SubmitButton pendingLabel="Saving…">Save entry</SubmitButton>
      </div>
    </form>
  );
}
