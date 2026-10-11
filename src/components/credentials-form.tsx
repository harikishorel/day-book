'use client';

import { useActionState } from 'react';
import { signInWithCredentials, type LoginState } from '@/app/actions/auth';
import { SubmitButton } from '@/components/submit-button';
import { FormNotice, inputStyles, labelStyles } from '@/components/ui';

export function CredentialsForm() {
  const [state, formAction] = useActionState<LoginState, FormData>(signInWithCredentials, {});

  return (
    <details className="group mt-5 max-w-sm">
      <summary className="cursor-pointer text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">
        Sign in with email and password
      </summary>
      <form action={formAction} className="mt-4 space-y-4 rounded-3xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.36)] p-4">
        <p className="text-sm text-muted-foreground">
          For accounts that have already set a password in Settings.
        </p>
        <div>
          <label htmlFor="login-email" className={labelStyles}>
            Email
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            className={inputStyles}
          />
        </div>
        <div>
          <label htmlFor="login-password" className={labelStyles}>
            Password
          </label>
          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className={inputStyles}
          />
        </div>
        <FormNotice tone="error">{state.error}</FormNotice>
        <SubmitButton variant="outline" pendingLabel="Signing in…" className="w-full">
          Sign in
        </SubmitButton>
      </form>
    </details>
  );
}
