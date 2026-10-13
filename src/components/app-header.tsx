import { signOutAction } from '@/app/actions/auth';
import Link from 'next/link';
import { BrandLogo } from '@/components/BrandLogo';
import { BottomNav, NavLinks } from '@/components/nav-links';
import { WorkspaceSwitcher } from '@/components/workspace-switcher';
import type { SessionUser } from '@/lib/session';
import type { Workspace } from '@/lib/types';

/**
 * Rendered once by the protected layout, so it persists across route changes instead of remounting.
 *  - phones (<768px): slim top bar (logo, workspace, sign out) + <BottomNav> tab bar
 *  - tablets (768-1023px): the pill nav drops onto its own row so nothing is squeezed
 *  - desktop (1024px+): one row
 * The top padding is the notch / status-bar inset, needed because the app draws edge to edge when installed.
 */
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
  const isSuperAdmin = user.role === 'SUPER_ADMIN';

  return (
    <>
      <header
        className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0a0f0d]/70 backdrop-blur-2xl"
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
      >
        <div
          className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 sm:px-6 lg:gap-x-6"
          style={{ paddingLeft: 'max(1rem, env(safe-area-inset-left, 0px))', paddingRight: 'max(1rem, env(safe-area-inset-right, 0px))' }}
        >
          <Link href="/dashboard" prefetch={true} aria-label="ReflectHQ home" className="shrink-0">
            <BrandLogo markClassName="size-8" />
          </Link>

          {/* On tablets the pill nav takes its own row; from 1024px it sits inline beside the logo. */}
          <div className="order-last hidden basis-full md:block lg:order-none lg:basis-auto">
            <NavLinks isSuperAdmin={isSuperAdmin} />
          </div>

          <div className="ml-auto flex min-w-0 items-center gap-2 sm:gap-3">
            <div className="min-w-0 max-w-[9.5rem] sm:max-w-56">
              <WorkspaceSwitcher workspaces={workspaces} currentId={currentId} />
            </div>

            {user.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.image}
                alt=""
                referrerPolicy="no-referrer"
                className="hidden size-8 rounded-full border border-white/10 object-cover sm:block"
              />
            ) : (
              <span
                aria-hidden="true"
                className="hidden size-8 items-center justify-center rounded-full bg-white/[0.1] text-sm font-semibold text-white sm:inline-flex"
              >
                {display.slice(0, 1).toUpperCase()}
              </span>
            )}

            <form action={signOutAction}>
              <button
                type="submit"
                aria-label="Sign out"
                className="inline-flex size-11 items-center justify-center rounded-full text-zinc-400 transition-[color,background-color,scale] duration-150 hover:bg-white/[0.08] hover:text-white active:scale-[0.98] sm:h-9 sm:w-auto sm:px-3 sm:text-sm"
              >
                <svg viewBox="0 0 20 20" className="size-5 sm:hidden" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M8 4H5.5A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8M12 6.5 15.5 10 12 13.5M15.5 10H8" />
                </svg>
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      <BottomNav isSuperAdmin={isSuperAdmin} />
    </>
  );
}
