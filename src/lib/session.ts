import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { auth } from '@/auth';
import { users } from '@/db/schema';
import { db } from '@/lib/db';
import type { UserRole } from '@/lib/constants';

export type SessionUser = {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  role: UserRole;
};

const loadUser = cache(async (id: string): Promise<SessionUser | null> => {
  const [row] = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      image: users.image,
      role: users.role,
    })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);
  return row ?? null;
});

/**
 * The signed-in user, re-read from the database. The JWT's copy of `role` can be
 * stale (promotions/demotions happen in SQL), so every authorization decision
 * should come through here rather than through `session.user.role`.
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;
  return loadUser(id);
});

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect('/');
  return user;
}

export async function requireSuperAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== 'SUPER_ADMIN') redirect('/dashboard');
  return user;
}
