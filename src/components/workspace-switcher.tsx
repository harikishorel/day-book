'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { switchWorkspace } from '@/app/(protected)/actions';
import type { Workspace } from '@/lib/types';
import { cn } from '@/lib/utils';

const ROLE_LABEL = { ORG_ADMIN: 'Org admin', ORG_MEMBER: 'Member' } as const;

function title(workspace: Workspace): string {
  return workspace.kind === 'PERSONAL' ? '👤 Personal Workspace' : `🏢 ${workspace.label}`;
}

export function WorkspaceSwitcher({
  workspaces,
  currentId,
}: {
  workspaces: Workspace[];
  currentId: string;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const rootRef = useRef<HTMLDivElement>(null);
  const current = workspaces.find((w) => w.id === currentId) ?? workspaces[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  function choose(id: string) {
    setOpen(false);
    if (id === currentId) return;
    setError(null);
    startTransition(async () => {
      const result = await switchWorkspace(id);
      if (result.error) setError(result.error);
    });
  }

  if (!current) return null;

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Switch workspace"
        onClick={() => setOpen((v) => !v)}
        disabled={pending}
        className="inline-flex h-9 max-w-56 items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-4 text-sm font-medium text-white transition-all hover:bg-white/[0.09] active:scale-[0.98] disabled:opacity-60"
      >
        <span className="truncate">{title(current)}</span>
        <svg viewBox="0 0 20 20" className="size-3.5 shrink-0 text-muted-foreground" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M5 8l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="Workspaces"
          className="absolute right-0 z-50 mt-2 w-72 overflow-hidden rounded-3xl border border-white/10 bg-popover/90 py-1.5 shadow-[0_16px_48px_rgba(0,0,0,0.5)] backdrop-blur-2xl"
        >
          {workspaces.map((workspace) => {
            const selected = workspace.id === currentId;
            return (
              <li key={workspace.id} role="option" aria-selected={selected}>
                <button
                  type="button"
                  onClick={() => choose(workspace.id)}
                  className={cn(
                    'flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-muted',
                    selected && 'bg-primary/10',
                  )}
                >
                  <span className="truncate">{title(workspace)}</span>
                  {workspace.kind === 'OFFICIAL' && (
                    <span className="shrink-0 text-xs text-muted-foreground">{ROLE_LABEL[workspace.orgRole]}</span>
                  )}
                </button>
              </li>
            );
          })}
          {workspaces.length === 1 && (
            <li className="border-t border-border px-3 py-2 text-xs text-muted-foreground">
              Organizations you are added to will appear here.
            </li>
          )}
        </ul>
      )}

      {error && (
        <p role="alert" className="absolute right-0 mt-1 w-72 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
