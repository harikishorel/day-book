'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { createEntry } from '@/app/(protected)/journal/actions';
import { Combobox } from '@/components/combobox';
import { DatePicker } from '@/components/date-picker';
import { Markdown } from '@/components/markdown';
import { Select } from '@/components/select';
import { SubmitButton } from '@/components/submit-button';
import { FieldError, FormNotice, SegmentedControl, labelStyles } from '@/components/ui';
import type { ActionState } from '@/lib/action-state';
import type { Workspace } from '@/lib/types';
import { formatNumber } from '@/lib/utils';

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
    <form ref={formRef} action={formAction} className="mx-auto flex max-w-3xl flex-col gap-5">
      {/* One column on phones. From 640px the Workspace spans the top row and Date + Module sit side by side. */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="entry-workspace" className={labelStyles}>
            Workspace
          </label>
          <Select
            id="entry-workspace"
            name="workspaceId"
            value={workspaceId}
            onChange={setWorkspaceId}
            block
            options={workspaces.map((w) => ({
              value: w.id,
              label: w.kind === 'PERSONAL' ? '👤 Personal Workspace' : `🏢 ${w.label}`,
            }))}
          />
        </div>

        <div>
          <label htmlFor="entry-date" className={labelStyles}>
            Date
          </label>
          <DatePicker id="entry-date" name="entryDate" value={date} onChange={setDate} />
        </div>

        {isOfficial && (
          <div>
            <label htmlFor="entry-module" className={labelStyles}>
              Module <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <Combobox
              id="entry-module"
              name="moduleName"
              maxLength={100}
              placeholder="Frontend, Backend, DevOps…"
              suggestions={moduleSuggestions}
            />
          </div>
        )}
      </div>
      <FieldError>{state.fieldErrors?.entryDate ?? state.fieldErrors?.moduleName}</FieldError>

      <div className="flex justify-end">
        <SegmentedControl
          label="Editor mode"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'write', label: 'Write' },
            { value: 'preview', label: 'Preview' },
          ]}
          className="w-full sm:w-auto"
        />
      </div>

      {/* The textarea is unmounted in preview mode, so the submitted value lives in a hidden input. */}
      <input type="hidden" name="content" value={content} />

      {/* Tall enough to fill the rest of a tablet screen; the effect above still grows it with long entries. */}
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
          className="block min-h-72 w-full resize-none rounded-3xl border border-white/[0.08] bg-white/[0.03] px-4 py-4 font-serif text-lg leading-relaxed text-white shadow-[0_8px_32px_rgba(0,0,0,0.36)] placeholder:text-zinc-500 focus:border-primary/50 focus:outline-none focus:ring-4 focus:ring-primary/10 sm:min-h-[max(24rem,calc(100dvh-27rem))] sm:px-5"
        />
      ) : (
        <div className="min-h-72 rounded-3xl border border-white/[0.08] bg-white/[0.03] px-4 py-4 shadow-[0_8px_32px_rgba(0,0,0,0.36)] sm:min-h-[max(24rem,calc(100dvh-27rem))] sm:px-5">
          {content.trim() ? (
            <Markdown>{content}</Markdown>
          ) : (
            <p className="text-muted-foreground">Nothing to preview yet.</p>
          )}
        </div>
      )}
      <FieldError>{state.fieldErrors?.content}</FieldError>
      <FormNotice tone="error">{state.error ?? state.fieldErrors?.workspaceId}</FormNotice>

      {/* On phones the save bar floats above the tab bar, so it stays reachable however long the entry gets. */}
      <div className="flex items-center justify-between gap-3 max-sm:sticky max-sm:bottom-[calc(var(--dock-offset)+0.75rem)] max-sm:z-30 max-sm:rounded-3xl max-sm:border max-sm:border-white/10 max-sm:bg-popover/90 max-sm:p-3 max-sm:shadow-[0_8px_32px_rgba(0,0,0,0.5)] max-sm:backdrop-blur-2xl">
        <p className="text-sm text-muted-foreground">
          {formatNumber(content.length)} characters
          <span className="hidden sm:inline">. Press Ctrl or Cmd + Enter to save.</span>
        </p>
        <SubmitButton pendingLabel="Saving…">Save entry</SubmitButton>
      </div>
    </form>
  );
}
