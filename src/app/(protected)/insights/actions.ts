'use server';

import { z } from 'zod';
import { fieldErrorsFrom, type ActionState } from '@/lib/action-state';
import { MAX_RANGE_DAYS } from '@/lib/constants';
import { getSessionUser } from '@/lib/session';
import { daysBetween, isValidISODate } from '@/lib/utils';
import { getWorkspaceState } from '@/lib/workspace';
import { AiServiceError, summarizeDiaryRange, type TokenUsage } from '@/services/aiService';

export type SummaryResult = {
  text: string;
  entryCount: number;
  model: string | null;
  usage: TokenUsage | null;
  executionTimeMs: number | null;
  startDate: string;
  endDate: string;
  workspaceLabel: string;
};

export type SummaryState = ActionState & { result?: SummaryResult };

const schema = z
  .object({
    startDate: z.string().refine(isValidISODate, 'Choose a valid start date.'),
    endDate: z.string().refine(isValidISODate, 'Choose a valid end date.'),
    query: z.string().trim().max(2000, 'Keep the question under 2,000 characters.').optional(),
    moduleName: z.string().trim().max(100).optional(),
  })
  .superRefine((value, ctx) => {
    if (!isValidISODate(value.startDate) || !isValidISODate(value.endDate)) return;
    if (value.startDate > value.endDate) {
      ctx.addIssue({ code: 'custom', path: ['endDate'], message: 'The end date must be on or after the start date.' });
    } else if (daysBetween(value.startDate, value.endDate) >= MAX_RANGE_DAYS) {
      ctx.addIssue({ code: 'custom', path: ['endDate'], message: `Choose a range of ${MAX_RANGE_DAYS} days or fewer.` });
    }
  });

export async function runSummary(_prev: SummaryState, formData: FormData): Promise<SummaryState> {
  const user = await getSessionUser();
  if (!user) return { error: 'Your session has expired. Sign in again.' };

  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error) };
  const { startDate, endDate, query, moduleName } = parsed.data;

  // The summary always runs against the workspace currently selected in the header.
  const { current } = await getWorkspaceState(user.id);

  try {
    const result = await summarizeDiaryRange({
      userId: user.id,
      startDate,
      endDate,
      query,
      scope: current.kind === 'PERSONAL' ? 'PERSONAL' : 'OFFICIAL',
      organizationId: current.organizationId,
      moduleName: current.kind === 'OFFICIAL' ? moduleName : null,
    });

    return {
      ok: true,
      result: {
        ...result,
        startDate,
        endDate,
        workspaceLabel: current.kind === 'PERSONAL' ? 'Personal Workspace' : current.label,
      },
    };
  } catch (error) {
    if (error instanceof AiServiceError) return { error: error.message };
    console.error('[insights] unexpected failure', error);
    return { error: 'Something went wrong while preparing the summary. Try again.' };
  }
}
