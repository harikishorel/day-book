'use server';

import { AuthError } from 'next-auth';
import { z } from 'zod';
import { signIn, signOut } from '@/auth';
import { findUserByEmail } from '@/lib/users';

export type LoginState = { error?: string };

export async function signInWithGoogle(): Promise<void> {
  await signIn('google', { redirectTo: '/dashboard' });
}

export async function signOutAction(): Promise<void> {
  await signOut({ redirectTo: '/' });
}

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(200),
});

export async function signInWithCredentials(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: 'Enter a valid email address and your password.' };
  const { email, password } = parsed.data;

  // Google-created accounts have no password until they set one in Settings.
  const existing = await findUserByEmail(email);
  if (existing && !existing.passwordHash) {
    return {
      error:
        'This account was created with Google. Continue with Google, then set a password in Settings to use email sign-in.',
    };
  }

  try {
    await signIn('credentials', { email, password, redirectTo: '/dashboard' });
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        error:
          error.type === 'CredentialsSignin'
            ? 'That email and password do not match.'
            : 'Sign-in failed. Try again.',
      };
    }
    // Successful sign-in redirects by throwing; let Next.js handle it.
    throw error;
  }
  return {};
}
