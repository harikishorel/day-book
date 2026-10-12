'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const LINKS = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/journal/new', label: 'New entry' },
  { href: '/insights', label: 'Insights' },
  { href: '/settings', label: 'Settings' },
];

export function NavLinks({ isSuperAdmin }: { isSuperAdmin: boolean }) {
  const pathname = usePathname();
  const links = isSuperAdmin ? [...LINKS, { href: '/admin/super', label: 'Administration' }] : LINKS;

  return (
    <nav
      aria-label="Main"
      className="flex flex-wrap items-center gap-0.5 rounded-full border border-white/[0.06] bg-white/[0.04] p-1"
    >
      {links.map((link) => {
        const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <Link
            key={link.href}
            href={link.href}
            prefetch={true}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'rounded-full px-3.5 py-1.5 text-sm font-medium transition-[color,background-color,border-color,box-shadow,scale,filter] duration-150 ease-out active:scale-[0.98]',
              active ? 'bg-white/[0.12] text-white' : 'text-zinc-400 hover:text-white',
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
