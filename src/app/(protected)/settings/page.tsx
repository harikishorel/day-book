import type { Metadata } from 'next';
import { eq } from 'drizzle-orm';
import { PasswordForm } from '@/components/password-form';
import { ThemePicker } from '@/components/theme-picker';
import { users } from '@/db/schema';
import { db } from '@/lib/db';
import { requireUser } from '@/lib/session';

export const metadata: Metadata = { title: 'Settings' };

export default async function SettingsPage() {
  const user = await requireUser();
  const [row] = await db
    .select({ passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);
  const hasPassword = Boolean(row?.passwordHash);

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-muted-foreground">Signed in as {user.email}.</p>
      </div>

      <section aria-labelledby="theme-heading" className="rounded-3xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.36)] p-6">
        <h2 id="theme-heading" className="text-lg font-semibold">
          Theme
        </h2>
        <p className="mb-4 mt-1 text-muted-foreground">Applies instantly and is remembered on this device.</p>
        <ThemePicker />
      </section>

      <section aria-labelledby="password-heading" className="rounded-3xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.36)] p-6">
        <h2 id="password-heading" className="text-lg font-semibold">
          {hasPassword ? 'Change password' : 'Set account password'}
        </h2>
        <p className="mb-4 mt-1 max-w-xl text-muted-foreground">
          {hasPassword
            ? 'You can sign in with email and password or with Google.'
            : 'You signed up with Google. Add a password to also sign in with your email. Google sign-in keeps working.'}
        </p>
        <PasswordForm hasPassword={hasPassword} />
      </section>
    </div>
  );
}
