import NextAuth, { CredentialsSignin } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import Google from 'next-auth/providers/google';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { authConfig } from '@/auth.config';
import { users } from '@/db/schema';
import { db } from '@/lib/db';
import { isDuplicateEntryError } from '@/lib/errors';
import { findUserByEmail } from '@/lib/users';

class GoogleOnlyAccountError extends CredentialsSignin {
  code = 'google_account_no_password';
}

const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(200),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    // Reads AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET from the environment.
    Google,
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(raw) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;

        const row = await findUserByEmail(parsed.data.email);
        if (!row) return null;

        if (!row.passwordHash) {
          // Surfaced to the login form as a friendly message.
          throw new GoogleOnlyAccountError();
        }

        const matches = await bcrypt.compare(parsed.data.password, row.passwordHash);
        if (!matches) return null;

        return { id: row.id, email: row.email, name: row.name, image: row.image, role: row.role };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,

    async signIn({ user, account, profile }) {
      if (account?.provider !== 'google') return true;

      const email = user.email?.trim().toLowerCase();
      // An unverified Google email could be used to take over a password account.
      if (!email || profile?.email_verified !== true) return false;

      try {
        const existing = await findUserByEmail(email);
        if (!existing) {
          await db.insert(users).values({
            email,
            name: user.name ?? null,
            image: user.image ?? null,
            role: 'USER',
            passwordHash: null,
          });
        }
      } catch (error) {
        // Two first sign-ins racing on the same email: the other one won, which is fine.
        if (!isDuplicateEntryError(error)) {
          console.error('[auth] could not create user', error);
          return false;
        }
      }
      return true;
    },

    // On sign-in, replace the provider's id (Google's `sub`) with our own UUID and role.
    async jwt({ token, user }) {
      if (user?.email) {
        const row = await findUserByEmail(user.email);
        if (row) {
          token.id = row.id;
          token.role = row.role;
          token.name = row.name;
          token.picture = row.image;
        }
      }
      return token;
    },
  },
});
