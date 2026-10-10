'use server';

import { revalidatePath } from 'next/cache';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { organizationMembers, organizations } from '@/db/schema';
import { fieldErrorsFrom, type ActionState } from '@/lib/action-state';
import { ORG_ROLES, type OrgRole } from '@/lib/constants';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/session';

/** Authoritative check: the role is re-read from the database, not taken from the JWT. */
async function denyUnlessSuperAdmin(): Promise<ActionState | null> {
  const user = await getSessionUser();
  if (!user || user.role !== 'SUPER_ADMIN') return { error: 'Only super admins can do this.' };
  return null;
}

const createOrgSchema = z.object({
  name: z.string().trim().min(2, 'Use at least 2 characters.').max(255, 'Use 255 characters or fewer.'),
  adminUserId: z
    .string()
    .optional()
    .refine((value) => !value || z.string().uuid().safeParse(value).success, 'Choose a user from the list.'),
});

const memberSchema = z.object({
  organizationId: z.string().uuid('Choose an organization.'),
  userId: z.string().uuid('Choose a user.'),
  role: z.enum(ORG_ROLES, { errorMap: () => ({ message: 'Choose a role.' }) }),
});

export async function createOrganization(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const denied = await denyUnlessSuperAdmin();
  if (denied) return denied;

  const parsed = createOrgSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error) };
  const { name, adminUserId } = parsed.data;

  try {
    await db.transaction(async (tx) => {
      const id = crypto.randomUUID();
      await tx.insert(organizations).values({ id, name });
      if (adminUserId) {
        await tx.insert(organizationMembers).values({ organizationId: id, userId: adminUserId, role: 'ORG_ADMIN' });
      }
    });
  } catch (error) {
    console.error('[admin] create organization failed', error);
    return { error: 'The organization could not be created. Check the selected user and try again.' };
  }

  revalidatePath('/admin/super');
  return { ok: true, message: `Created ${name}.` };
}

async function upsertMember(organizationId: string, userId: string, role: OrgRole): Promise<ActionState> {
  try {
    await db
      .insert(organizationMembers)
      .values({ organizationId, userId, role })
      .onDuplicateKeyUpdate({ set: { role } });
  } catch (error) {
    console.error('[admin] assign member failed', error);
    return { error: 'The assignment could not be saved. Check that the organization and user still exist.' };
  }
  revalidatePath('/admin/super');
  return { ok: true };
}

/** Adds a user to an organization, or changes their role if they are already in it. */
export async function assignMember(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const denied = await denyUnlessSuperAdmin();
  if (denied) return denied;

  const parsed = memberSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error) };

  const result = await upsertMember(parsed.data.organizationId, parsed.data.userId, parsed.data.role);
  return result.ok ? { ok: true, message: 'Assignment saved.' } : result;
}

export async function setMemberRole(organizationId: string, userId: string, role: OrgRole): Promise<ActionState> {
  const denied = await denyUnlessSuperAdmin();
  if (denied) return denied;

  const parsed = memberSchema.safeParse({ organizationId, userId, role });
  if (!parsed.success) return { error: 'That change was not valid.' };
  return upsertMember(organizationId, userId, role);
}

export async function removeMember(organizationId: string, userId: string): Promise<ActionState> {
  const denied = await denyUnlessSuperAdmin();
  if (denied) return denied;

  const parsed = memberSchema.pick({ organizationId: true, userId: true }).safeParse({ organizationId, userId });
  if (!parsed.success) return { error: 'That change was not valid.' };

  try {
    await db
      .delete(organizationMembers)
      .where(and(eq(organizationMembers.organizationId, organizationId), eq(organizationMembers.userId, userId)));
  } catch (error) {
    console.error('[admin] remove member failed', error);
    return { error: 'The member could not be removed. Try again.' };
  }

  revalidatePath('/admin/super');
  return { ok: true };
}
