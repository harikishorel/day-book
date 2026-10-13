'use client';

import { useState, useTransition } from 'react';
import { switchWorkspace } from '@/app/(protected)/actions';
import { Select, type SelectOption } from '@/components/select';
import type { Workspace } from '@/lib/types';

const ROLE_LABEL = { ORG_ADMIN: 'Org admin', ORG_MEMBER: 'Member' } as const;

function title(workspace: Workspace): string {
  return workspace.kind === 'PERSONAL' ? '👤 Personal Workspace' : `🏢 ${workspace.label}`;
}

/** The header workspace menu. It is the shared <Select>, so it always matches every other dropdown. */
export function WorkspaceSwitcher({
  workspaces,
  currentId,
}: {
  workspaces: Workspace[];
  currentId: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const options: SelectOption[] = workspaces.map((workspace) => ({
    value: workspace.id,
    label: title(workspace),
    hint: workspace.kind === 'OFFICIAL' ? ROLE_LABEL[workspace.orgRole] : undefined,
  }));

  function choose(id: string) {
    if (id === currentId) return;
    setError(null);
    startTransition(async () => {
      const result = await switchWorkspace(id);
      if (result.error) setError(result.error);
    });
  }

  return (
    <div className="relative">
      <Select
        aria-label="Switch workspace"
        size="sm"
        align="end"
        menuMinWidth={288}
        value={currentId}
        options={options}
        onChange={choose}
        disabled={pending}
        className="max-w-full"
        footer={workspaces.length === 1 ? 'Organizations you are added to will appear here.' : undefined}
      />
      {error && (
        <p role="alert" className="absolute right-0 mt-1 w-72 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
