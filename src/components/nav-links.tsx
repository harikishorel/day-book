'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { pressable } from '@/components/ui';

type IconProps = { className?: string };
const icon = (paths: ReactNode) =>
  function NavIcon({ className }: IconProps) {
    return (
      <svg viewBox="0 0 20 20" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {paths}
      </svg>
    );
  };

const CalendarIcon = icon(<><rect x="3" y="4.5" width="14" height="12" rx="3" /><path d="M3 8.5h14M7 3v3M13 3v3" /></>);
const PencilIcon = icon(<><path d="M4 16l.8-3.6L13.6 3.6a1.8 1.8 0 0 1 2.6 2.6L7.4 15.2 4 16z" /><path d="M12 5.2l2.8 2.8" /></>);
const SparkIcon = icon(<><path d="M9 3l1.4 3.9L14.3 8.3l-3.9 1.4L9 13.6 7.6 9.7 3.7 8.3l3.9-1.4L9 3z" /><path d="M15.5 12.5v4M13.5 14.5h4" /></>);
const SlidersIcon = icon(<><path d="M4 6h7M15 6h1M4 14h1M9 14h7" /><circle cx="13" cy="6" r="1.8" /><circle cx="7" cy="14" r="1.8" /></>);
const ShieldIcon = icon(<path d="M10 2.8l5.5 2v4.6c0 3.4-2.3 6-5.5 7.3-3.2-1.3-5.5-3.9-5.5-7.3V4.8L10 2.8z" />);

type NavItem = { href: string; label: string; short: string; Icon: (props: IconProps) => ReactNode };

function navItems(isSuperAdmin: boolean): NavItem[] {
  const items: NavItem[] = [
    { href: '/dashboard', label: 'Dashboard', short: 'Calendar', Icon: CalendarIcon },
    { href: '/journal/new', label: 'New entry', short: 'Write', Icon: PencilIcon },
    { href: '/insights', label: 'Insights', short: 'Insights', Icon: SparkIcon },
    { href: '/settings', label: 'Settings', short: 'Settings', Icon: SlidersIcon },
  ];
  if (isSuperAdmin) items.push({ href: '/admin/super', label: 'Administration', short: 'Admin', Icon: ShieldIcon });
  return items;
}

const isActive = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

/** Desktop and tablet navigation: the pill group in the header. Hidden below 768px, where <BottomNav> takes over. */
export function NavLinks({ isSuperAdmin, className }: { isSuperAdmin: boolean; className?: string }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className={cn('hidden items-center gap-0.5 rounded-full border border-white/[0.06] bg-white/[0.04] p-1 md:inline-flex', className)}
    >
      {navItems(isSuperAdmin).map(({ href, label }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            prefetch={true}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'rounded-full px-3.5 py-1.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40',
              pressable,
              active ? 'bg-white/[0.12] text-white' : 'text-zinc-400 hover:text-white',
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * Phone navigation: a fixed tab bar (Calendar, Write, Insights, Settings, plus Admin for super admins).
 * `data-bottom-nav` is what makes globals.css raise --dock-offset, so banners and page padding clear it.
 */
export function BottomNav({ isSuperAdmin }: { isSuperAdmin: boolean }) {
  const pathname = usePathname();
  const items = navItems(isSuperAdmin);

  return (
    <nav
      aria-label="Primary"
      data-bottom-nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08] bg-[#0a0f0d]/85 backdrop-blur-2xl md:hidden"
      style={{
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        paddingLeft: 'env(safe-area-inset-left, 0px)',
        paddingRight: 'env(safe-area-inset-right, 0px)',
      }}
    >
      <ul className={cn('mx-auto grid max-w-lg', items.length > 4 ? 'grid-cols-5' : 'grid-cols-4')}>
        {items.map(({ href, label, short, Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                prefetch={true}
                aria-current={active ? 'page' : undefined}
                aria-label={label}
                className={cn(
                  'flex h-16 min-w-11 flex-col items-center justify-center gap-1 text-[11px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/40',
                  pressable,
                  active ? 'text-primary' : 'text-zinc-400',
                )}
              >
                <span className={cn('flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-150', active && 'bg-primary/15')}>
                  <Icon className="size-5" />
                </span>
                <span>{short}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
