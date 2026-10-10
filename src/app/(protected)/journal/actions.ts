'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { diaryEntries } from '@/db/schema';
import { fieldErrorsFrom, type ActionState } from '@/lib/action-state';
import { MAX_ENTRY_CHARS, PERSONAL_WORKSPACE_ID } from '@/lib/constants';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/session';
import { isValidISODate } from '@/lib/utils';
import { getMembership, setWorkspaceCookie } from '@/lib/workspace';

const SESSION_EXPIRED = 'Your session has expired. Sign in again.';

const entryFields = {
  content: z
    .string()
    .trim()
    .min(1, 'Write something before saving.')
    .max(MAX_ENTRY_CHARS, `Entries are limited to ${MAX_ENTRY_CHARS.toLocaleString('en-US')} characters.`),
  entryDate: z.string().refine(isValidISODate, 'Choose a valid date.'),
  moduleName: z.string().trim().max(100, 'Module names are limited to 100 characters.').optional(),
};

const createSchema = z.object({ ...entryFields, workspaceId: z.string().min(1) });
const updateSchema = z.object({ ...entryFields, id: z.string().uuid() });

export async function createEntry(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: SESSION_EXPIRED };

  const parsed = createSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error) };
  const { content, entryDate, workspaceId, moduleName } = parsed.data;

  let organizationId: string | null = null;
  if (workspaceId !== PERSONAL_WORKSPACE_ID) {
    const membership = await getMembership(user.id, workspaceId);
    if (!membership) return { error: 'You are not a member of that organization.' };
    organizationId = workspaceId;
  }

  try {
    await db.insert(diaryEntries).values({
      userId: user.id,
      scope: organizationId ? 'OFFICIAL' : 'PERSONAL',
      organizationId,
      moduleName: organizationId ? moduleName || null : null,
      content,
      entryDate,
    });
  } catch (error) {
    console.error('[entries] create failed', error);
    return { error: 'The entry could not be saved. Try again.' };
  }

  // Land on the workspace the entry was written in, so it is visible straight away.
  await setWorkspaceCookie(organizationId ?? PERSONAL_WORKSPACE_ID);
  revalidatePath('/dashboard');
  redirect(`/dashboard?date=${entryDate}`);
}

export async function updateEntry(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: SESSION_EXPIRED };

  const parsed = updateSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error) };
  const { id, content, entryDate, moduleName } = parsed.data;

  // Only the author can edit, whatever their role. Admins read; they do not rewrite.
  const [existing] = await db
    .select({ scope: diaryEntries.scope })
    .from(diaryEntries)
    .where(and(eq(diaryEntries.id, id), eq(diaryEntries.userId, user.id)))
    .limit(1);
  if (!existing) return { error: 'That entry no longer exists, or you cannot edit it.' };

  try {
    await db
      .update(diaryEntries)
      .set({
        content,
        entryDate,
        moduleName: existing.scope === 'OFFICIAL' ? moduleName || null : null,
      })
      .where(and(eq(diaryEntries.id, id), eq(diaryEntries.userId, user.id)));
  } catch (error) {
    console.error('[entries] update failed', error);
    return { error: 'Your changes could not be saved. Try again.' };
  }

  revalidatePath('/dashboard');
  return { ok: true };
}

export async function deleteEntry(entryId: string): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: SESSION_EXPIRED };
  if (!z.string().uuid().safeParse(entryId).success) return { error: 'That entry could not be found.' };

  try {
    await db
      .delete(diaryEntries)
      .where(and(eq(diaryEntries.id, entryId), eq(diaryEntries.userId, user.id)));
  } catch (error) {
    console.error('[entries] delete failed', error);
    return { error: 'The entry could not be deleted. Try again.' };
  }

  revalidatePath('/dashboard');
  return { ok: true };
}
