'use client';

import { useActionState } from 'react';
import { setPassword } from '@/app/(protected)/settings/actions';
import { SubmitButton } from '@/components/submit-button';
import { FieldError, FormNotice, inputStyles, labelStyles } from '@/components/ui';
import type { ActionState } from '@/lib/action-state';

export function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const [state, formAction] = useActionState<ActionState, FormData>(setPassword, {});

  return (
    <form action={formAction} className="max-w-md space-y-4">
      {hasPassword && (
        <div>
          <label htmlFor="current-password" className={labelStyles}>
            Current password
          </label>
          <input
            id="current-password"
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            required
            className={inputStyles}
          />
          <FieldError>{state.fieldErrors?.currentPassword}</FieldError>
        </div>
      )}

      <div>
        <label htmlFor="new-password" className={labelStyles}>
          {hasPassword ? 'New password' : 'Password'}
        </label>
        <input
          id="new-password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          className={inputStyles}
          aria-describedby="password-hint"
        />
        <p id="password-hint" className="mt-1.5 text-sm text-muted-foreground">
          At least 8 characters.
        </p>
        <FieldError>{state.fieldErrors?.password}</FieldError>
      </div>

      <div>
        <label htmlFor="confirm-password" className={labelStyles}>
          Confirm password
        </label>
        <input
          id="confirm-password"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          className={inputStyles}
        />
        <FieldError>{state.fieldErrors?.confirmPassword}</FieldError>
      </div>

      <FormNotice tone="error">{state.error}</FormNotice>
      <FormNotice tone="success">{state.ok ? state.message : undefined}</FormNotice>

      <SubmitButton pendingLabel="Saving…">{hasPassword ? 'Change password' : 'Set password'}</SubmitButton>
    </form>
  );
}
