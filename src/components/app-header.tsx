import { signOutAction } from '@/app/actions/auth';
import Link from 'next/link';
import { NavLinks } from '@/components/nav-links';
import { WorkspaceSwitcher } from '@/components/workspace-switcher';
import type { SessionUser } from '@/lib/session';
import type { Workspace } from '@/lib/types';

export function AppHeader({
  user,
  workspaces,
  currentId,
}: {
  user: SessionUser;
  workspaces: Workspace[];
  currentId: string;
}) {
  const display = user.name || user.email;

  return (
    <header className="border-b border-border bg-card">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
        <Link href="/dashboard" className="text-lg font-semibold tracking-tight">
          Daybook
        </Link>

        <NavLinks isSuperAdmin={user.role === 'SUPER_ADMIN'} />

        <div className="ml-auto flex items-center gap-3">
          <WorkspaceSwitcher workspaces={workspaces} currentId={currentId} />

          <div className="flex items-center gap-2">
            {user.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.image}
                alt=""
                referrerPolicy="no-referrer"
                className="size-8 rounded-full border border-border object-cover"
              />
            ) : (
              <span
                aria-hidden="true"
                className="inline-flex size-8 items-center justify-center rounded-full bg-muted text-sm font-semibold"
              >
                {display.slice(0, 1).toUpperCase()}
              </span>
            )}
            <form action={signOutAction}>
              <button
                type="submit"
                className="rounded-md px-2 py-1 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </div>
    </header>
  );
}
