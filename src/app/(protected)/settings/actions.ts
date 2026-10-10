'use server';

import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { users } from '@/db/schema';
import { fieldErrorsFrom, type ActionState } from '@/lib/action-state';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/session';

// bcrypt only reads the first 72 bytes, so longer passwords would be silently truncated.
const withinBcryptLimit = (value: string) => new TextEncoder().encode(value).length <= 72;

const schema = z
  .object({
    currentPassword: z.string().max(200).optional(),
    password: z
      .string()
      .min(8, 'Use at least 8 characters.')
      .refine(withinBcryptLimit, 'Use 72 bytes or fewer (about 72 characters).'),
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: 'The two passwords do not match.',
    path: ['confirmPassword'],
  });

export async function setPassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: 'Your session has expired. Sign in again.' };

  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error) };
  const { password, currentPassword } = parsed.data;

  const [row] = await db
    .select({ passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);
  if (!row) return { error: 'Your account could not be found. Sign in again.' };

  // Changing an existing password needs the old one; first-time setting (Google sign-ups) does not.
  if (row.passwordHash) {
    if (!currentPassword) return { fieldErrors: { currentPassword: 'Enter your current password.' } };
    const matches = await bcrypt.compare(currentPassword, row.passwordHash);
    if (!matches) return { fieldErrors: { currentPassword: 'That is not your current password.' } };
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10);
    await db.update(users).set({ passwordHash }).where(eq(users.id, user.id));
  } catch (error) {
    console.error('[settings] could not save password', error);
    return { error: 'The password could not be saved. Try again.' };
  }

  return {
    ok: true,
    message: row.passwordHash
      ? 'Password changed.'
      : 'Password set. You can now sign in with your email and password as well as Google.',
  };
}
