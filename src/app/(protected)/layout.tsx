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
      {/* Bottom padding clears the phone tab bar and the home indicator (see --dock-offset in globals.css). */}
      <main className="mx-auto max-w-6xl px-4 pb-[calc(var(--dock-offset)+2rem)] pt-6 sm:px-6 sm:pt-8">{children}</main>
    </div>
  );
}
