import type { Metadata } from 'next';
import Link from 'next/link';
import { DateStrip } from '@/components/date-strip';
import { EntryList } from '@/components/entry-list';
import { buttonStyles } from '@/components/ui';
import { requireUser } from '@/lib/session';
import {
  addDays,
  cn,
  dashboardHref,
  dayOfMonth,
  isValidISODate,
  monthYear,
  todayISO,
  weekdayLong,
} from '@/lib/utils';
import { getWorkspaceState } from '@/lib/workspace';
import { getDayCounts, getEntriesForDay, getKnownModules } from '@/services/entryService';

export const metadata: Metadata = { title: 'Dashboard' };

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; module?: string }>;
}) {
  const user = await requireUser();
  const { current } = await getWorkspaceState(user.id);
  const params = await searchParams;

  const today = todayISO();
  const date = params.date && isValidISODate(params.date) ? params.date : today;
  const moduleName =
    current.kind === 'OFFICIAL' && params.module ? params.module.trim().slice(0, 100) || undefined : undefined;

  const [entries, counts, modules] = await Promise.all([
    getEntriesForDay(user.id, current, date, moduleName),
    getDayCounts(user.id, current, addDays(date, -3), addDays(date, 3), moduleName),
    getKnownModules(user.id, current),
  ]);

  const newEntryHref = `/journal/new?date=${date}`;
  const showAuthors = current.kind === 'OFFICIAL' && current.orgRole === 'ORG_ADMIN';

  return (
    <div className="space-y-8">
      <DateStrip selected={date} today={today} counts={counts} moduleName={moduleName} />

      {current.kind === 'OFFICIAL' && modules.length > 0 && (
        <nav aria-label="Filter by module" className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">Module</span>
          {[undefined, ...modules].map((name) => {
            const active = name === moduleName;
            return (
              <Link
                key={name ?? 'all'}
                href={dashboardHref(date, name)}
                scroll={false}
                aria-current={active ? 'true' : undefined}
                className={cn(
                  'rounded-full border px-3 py-1 transition-colors',
                  active ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:bg-muted',
                )}
              >
                {name ?? 'All modules'}
              </Link>
            );
          })}
        </nav>
      )}

      <section className="grid gap-6 lg:grid-cols-[11rem_1fr] lg:gap-10">
        <div className="lg:sticky lg:top-6 lg:self-start">
          <p className="text-6xl font-semibold leading-none tracking-tight tabular-nums">{dayOfMonth(date)}</p>
          <p className="mt-2 text-lg font-medium">{weekdayLong(date)}</p>
          <p className="text-muted-foreground">{monthYear(date)}</p>
          <p className="mt-3 text-sm text-muted-foreground">
            {current.kind === 'PERSONAL' ? 'Personal Workspace' : current.label}
          </p>
          <Link href={newEntryHref} className={cn(buttonStyles('primary'), 'mt-5')}>
            New entry
          </Link>
        </div>

        <div className="min-w-0">
          {entries.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border bg-card p-8">
              <h2 className="text-lg font-semibold">Nothing logged for {weekdayLong(date)}</h2>
              <p className="mt-1 max-w-md text-muted-foreground">
                {current.kind === 'PERSONAL'
                  ? 'Write down what happened or how it felt. Entries here are visible only to you.'
                  : 'Log what you worked on, tagged with a module, so it can be summarized later.'}
              </p>
              <Link href={newEntryHref} className={cn(buttonStyles('outline'), 'mt-4')}>
                Write an entry for this day
              </Link>
            </div>
          ) : (
            <EntryList
              entries={entries}
              revealKey={`${current.id}:${date}:${moduleName ?? ''}`}
              showAuthors={showAuthors}
              knownModules={modules}
            />
          )}
        </div>
      </section>
    </div>
  );
}
