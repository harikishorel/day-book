import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { and, asc, eq } from 'drizzle-orm';
import { organizationMembers, organizations } from '@/db/schema';
import { PERSONAL_WORKSPACE_ID, WORKSPACE_COOKIE, type OrgRole } from '@/lib/constants';
import { db } from '@/lib/db';
import type { OrgWorkspace, PersonalWorkspace, Workspace } from '@/lib/types';

export const getWorkspaceState = cache(
  async (userId: string): Promise<{ workspaces: Workspace[]; current: Workspace }> => {
    const memberships = await db
      .select({
        organizationId: organizations.id,
        name: organizations.name,
        role: organizationMembers.role,
      })
      .from(organizationMembers)
      .innerJoin(organizations, eq(organizationMembers.organizationId, organizations.id))
      .where(eq(organizationMembers.userId, userId))
      .orderBy(asc(organizations.name));

    const personal: PersonalWorkspace = {
      kind: 'PERSONAL',
      id: PERSONAL_WORKSPACE_ID,
      label: 'Personal Workspace',
      organizationId: null,
      orgRole: null,
    };

    const orgs: OrgWorkspace[] = memberships.map((m) => ({
      kind: 'OFFICIAL',
      id: m.organizationId,
      label: m.name,
      organizationId: m.organizationId,
      orgRole: m.role,
    }));

    const workspaces: Workspace[] = [personal, ...orgs];
    const wanted = (await cookies()).get(WORKSPACE_COOKIE)?.value;
    // A stale cookie (left an org, wrong user) silently falls back to Personal.
    const current = workspaces.find((w) => w.id === wanted) ?? personal;

    return { workspaces, current };
  },
);

export async function getMembership(
  userId: string,
  organizationId: string,
): Promise<{ role: OrgRole } | null> {
  const [row] = await db
    .select({ role: organizationMembers.role })
    .from(organizationMembers)
    .where(
      and(
        eq(organizationMembers.userId, userId),
        eq(organizationMembers.organizationId, organizationId),
      ),
    )
    .limit(1);
  return row ?? null;
}

export async function setWorkspaceCookie(workspaceId: string): Promise<void> {
  (await cookies()).set(WORKSPACE_COOKIE, workspaceId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  });
}
