'use client';

import type { ReactNode } from 'react';
import { useFormStatus } from 'react-dom';
import { buttonStyles, type ButtonSize, type ButtonVariant } from '@/components/ui';
import { cn } from '@/lib/utils';

export function SubmitButton({
  children,
  pendingLabel = 'Working…',
  variant,
  size,
  className,
}: {
  children: ReactNode;
  pendingLabel?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className={cn(buttonStyles(variant, size), className)}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}
