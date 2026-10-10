import type { Metadata } from 'next';
import { EntryEditor } from '@/components/entry-editor';
import { MODULE_SUGGESTIONS } from '@/lib/constants';
import { requireUser } from '@/lib/session';
import { isValidISODate, todayISO } from '@/lib/utils';
import { getWorkspaceState } from '@/lib/workspace';
import { getKnownModules } from '@/services/entryService';

export const metadata: Metadata = { title: 'New entry' };

export default async function NewEntryPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const user = await requireUser();
  const { workspaces, current } = await getWorkspaceState(user.id);
  const { date } = await searchParams;

  const defaultDate = date && isValidISODate(date) ? date : todayISO();
  const used = await getKnownModules(user.id, current);
  const moduleSuggestions = [...new Set([...used, ...MODULE_SUGGESTIONS])];

  return (
    <div className="space-y-6">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-2xl font-semibold tracking-tight">New entry</h1>
        <p className="mt-1 text-muted-foreground">
          You can add as many entries to a day as you like, in any workspace.
        </p>
      </div>
      {/* Keyed by workspace so switching workspaces in the header resets the form. */}
      <EntryEditor
        key={current.id}
        workspaces={workspaces}
        defaultWorkspaceId={current.id}
        defaultDate={defaultDate}
        moduleSuggestions={moduleSuggestions}
      />
    </div>
  );
}
