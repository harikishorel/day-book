import type { Metadata } from 'next';
import { InsightsForm } from '@/components/insights-form';
import { MODULE_SUGGESTIONS } from '@/lib/constants';
import { requireUser } from '@/lib/session';
import { todayISO } from '@/lib/utils';
import { getWorkspaceState } from '@/lib/workspace';
import { getKnownModules } from '@/services/entryService';

export const metadata: Metadata = { title: 'Insights' };

// Gemini calls can take a while; allow the server action up to a minute on Vercel.
export const maxDuration = 60;

export default async function InsightsPage() {
  const user = await requireUser();
  const { current } = await getWorkspaceState(user.id);
  const used = await getKnownModules(user.id, current);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Insights</h1>
        <p className="mt-1 max-w-2xl text-muted-foreground">
          Summarize any stretch of your journal. Switch workspace in the header to summarize a different log.
        </p>
      </div>
      <InsightsForm
        key={current.id}
        today={todayISO()}
        workspaceLabel={current.kind === 'PERSONAL' ? 'Personal Workspace' : current.label}
        isOfficial={current.kind === 'OFFICIAL'}
        moduleSuggestions={[...new Set([...used, ...MODULE_SUGGESTIONS])]}
      />
    </div>
  );
}
