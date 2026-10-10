'use server';

import { revalidatePath } from 'next/cache';
import { PERSONAL_WORKSPACE_ID } from '@/lib/constants';
import { getSessionUser } from '@/lib/session';
import { getMembership, setWorkspaceCookie } from '@/lib/workspace';

/** Remembers the active workspace in a cookie after checking the user may use it. */
export async function switchWorkspace(workspaceId: string): Promise<{ error?: string }> {
  const user = await getSessionUser();
  if (!user) return { error: 'Your session has expired. Sign in again.' };

  if (workspaceId !== PERSONAL_WORKSPACE_ID) {
    const membership = await getMembership(user.id, workspaceId);
    if (!membership) return { error: 'You are not a member of that organization.' };
  }

  await setWorkspaceCookie(workspaceId);
  revalidatePath('/', 'layout');
  return {};
}
