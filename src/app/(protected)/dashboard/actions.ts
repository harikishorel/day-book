'use server';

import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { diaryEntries } from '@/db/schema';
import { MAX_ENTRY_CHARS } from '@/lib/constants';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/session';
import type { EntryView } from '@/lib/types';
import { isValidISODate } from '@/lib/utils';
import { getWorkspaceState } from '@/lib/workspace';

export type QuickEntryResult = { entry?: EntryView; error?: string };

const schema = z.object({
  entryDate: z.string().refine(isValidISODate, 'Choose a valid date.'),
  content: z
    .string()
    .trim()
    .min(1, 'Write something before saving.')
    .max(MAX_ENTRY_CHARS, `Entries are limited to ${MAX_ENTRY_CHARS.toLocaleString('en-US')} characters.`),
  moduleName: z.string().trim().max(100, 'Module names are limited to 100 characters.').optional(),
});

/**
 * Saves a note without leaving the page (unlike createEntry, which redirects) and returns it so the
 * client cache can show it immediately. It always writes to the workspace currently selected in the
 * header; getWorkspaceState only lists organizations the user belongs to.
 */
export async function quickCreateEntry(input: {
  entryDate: string;
  content: string;
  moduleName?: string;
}): Promise<QuickEntryResult> {
  const user = await getSessionUser();
  if (!user) return { error: 'Your session has expired. Sign in again.' };

  const parsed = schema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'That entry is not valid.' };
  const { entryDate, content, moduleName } = parsed.data;

  const { current } = await getWorkspaceState(user.id);
  const organizationId = current.kind === 'OFFICIAL' ? current.organizationId : null;
  const scope = organizationId ? 'OFFICIAL' : 'PERSONAL';
  const entryModule = organizationId ? moduleName || null : null;
  const id = crypto.randomUUID();

  let createdAt: Date;
  try {
    await db.insert(diaryEntries).values({ id, userId: user.id, scope, organizationId, moduleName: entryModule, content, entryDate });
    // Read the timestamp back so the client sees exactly what the database stored.
    const [row] = await db.select({ createdAt: diaryEntries.createdAt }).from(diaryEntries).where(eq(diaryEntries.id, id)).limit(1);
    createdAt = row?.createdAt ?? new Date();
  } catch (error) {
    console.error('[entries] quick create failed', error);
    return { error: 'The entry could not be saved. Try again.' };
  }

  // Also drops any prefetched copy of the dashboard from the client router cache.
  revalidatePath('/dashboard');

  return {
    entry: {
      id,
      content,
      entryDate,
      scope,
      moduleName: entryModule,
      authorName: user.name || user.email.split('@')[0] || user.email,
      isMine: true,
      createdAt: createdAt.toISOString(),
    },
  };
}
