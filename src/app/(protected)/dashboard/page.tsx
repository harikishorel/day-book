import type { Metadata } from 'next';
import { AppleCalendarStudio } from '@/components/AppleCalendarStudio';
import {
  DEFAULT_CALENDAR_VIEW,
  addMonths,
  isCalendarView,
  lastOfMonth,
} from '@/lib/calendar';
import { requireUser } from '@/lib/session';
import { appTimeZone, firstOfMonth, isValidISODate, todayISO } from '@/lib/utils';
import { getWorkspaceState } from '@/lib/workspace';
import { getEntriesInRange, getKnownModules } from '@/services/entryService';

export const metadata: Metadata = { title: 'Dashboard' };

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; view?: string; module?: string }>;
}) {
  const user = await requireUser();
  const { current } = await getWorkspaceState(user.id);
  const params = await searchParams;

  const today = todayISO();
  const date = params.date && isValidISODate(params.date) ? params.date : today;
  const view = isCalendarView(params.view) ? params.view : DEFAULT_CALENDAR_VIEW;

  // One query warms the client cache for the month on screen and the months either side. Everything
  // after that (other days, weeks, months, views) is served from memory or one small API call.
  const from = firstOfMonth(addMonths(date, -1));
  const to = lastOfMonth(addMonths(date, 1));

  const [entries, modules] = await Promise.all([
    getEntriesInRange(user.id, current, from, to),
    getKnownModules(user.id, current),
  ]);

  const requested = current.kind === 'OFFICIAL' && params.module ? params.module.trim().slice(0, 100) : '';
  const initialModule = requested && modules.includes(requested) ? requested : undefined;

  return (
    <AppleCalendarStudio
      // A different workspace is a different log: start with an empty cache.
      key={current.id}
      workspaceId={current.id}
      workspaceLabel={current.kind === 'PERSONAL' ? 'Personal Workspace' : current.label}
      isOfficial={current.kind === 'OFFICIAL'}
      showAuthors={current.kind === 'OFFICIAL' && current.orgRole === 'ORG_ADMIN'}
      today={today}
      timeZone={appTimeZone()}
      initialDate={date}
      initialView={view}
      initialModule={initialModule}
      knownModules={modules}
      seed={{ from, to, entries }}
    />
  );
}
