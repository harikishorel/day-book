import { signOutAction } from '@/app/actions/auth';
import Link from 'next/link';
import { NavLinks } from '@/components/nav-links';
import { WorkspaceSwitcher } from '@/components/workspace-switcher';
import type { SessionUser } from '@/lib/session';
import type { Workspace } from '@/lib/types';

/** Rendered once by the protected layout, so it persists across route changes instead of remounting. */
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
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0a0f0d]/70 backdrop-blur-2xl">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
        <Link
          href="/dashboard"
          prefetch={true}
          className="flex items-center gap-2.5 text-lg font-semibold tracking-tight text-white"
        >
          <span
            aria-hidden="true"
            className="size-2.5 rounded-full bg-primary"
            style={{ boxShadow: '0 0 14px 2px hsl(var(--primary) / 0.8)' }}
          />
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
                className="size-8 rounded-full border border-white/10 object-cover"
              />
            ) : (
              <span
                aria-hidden="true"
                className="inline-flex size-8 items-center justify-center rounded-full bg-white/[0.1] text-sm font-semibold text-white"
              >
                {display.slice(0, 1).toUpperCase()}
              </span>
            )}
            <form action={signOutAction}>
              <button
                type="submit"
                className="rounded-full px-3 py-1.5 text-sm text-zinc-400 transition-[color,background-color,border-color,box-shadow,scale,filter] duration-150 ease-out hover:bg-white/[0.08] hover:text-white active:scale-[0.98]"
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
