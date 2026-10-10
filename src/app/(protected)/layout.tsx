import type { ReactNode } from 'react';
import { AppHeader } from '@/components/app-header';
import { requireUser } from '@/lib/session';
import { getWorkspaceState } from '@/lib/workspace';

export default async function ProtectedLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const { workspaces, current } = await getWorkspaceState(user.id);

  return (
    <div className="min-h-dvh">
      <AppHeader user={user} workspaces={workspaces} currentId={current.id} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
