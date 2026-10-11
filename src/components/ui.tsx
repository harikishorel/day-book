import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type ButtonVariant = 'primary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md';

/** The glass panel used for top-level surfaces. Nest plain `bg-white/[0.04]` cards inside it, not more blur. */
export const glassCard =
  'backdrop-blur-2xl bg-white/[0.03] border border-white/[0.08] shadow-[0_8px_32px_rgba(0,0,0,0.36)] rounded-3xl';

export function buttonStyles(variant: ButtonVariant = 'primary', size: ButtonSize = 'md'): string {
  return cn(
    'inline-flex items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap select-none',
    'transition-all duration-200 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50',
    size === 'sm' ? 'h-8 px-4 text-sm' : 'h-10 px-5 text-sm',
    variant === 'primary' && 'bg-primary text-primary-foreground shadow-lg shadow-primary/20 hover:brightness-110',
    variant === 'outline' && 'border border-white/10 bg-white/[0.05] text-white hover:bg-white/[0.1]',
    variant === 'ghost' && 'text-zinc-300 hover:bg-white/[0.08] hover:text-white',
    variant === 'danger' && 'bg-destructive text-white hover:brightness-110',
  );
}

export const inputStyles =
  'h-10 w-full rounded-full border border-white/10 bg-white/[0.05] px-4 text-sm text-white placeholder:text-zinc-500 ' +
  'transition-colors hover:bg-white/[0.07] focus:border-primary/60 focus:bg-white/[0.08] focus:outline-none focus:ring-4 focus:ring-primary/15 disabled:opacity-60';

export const textareaStyles =
  'w-full rounded-3xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-white placeholder:text-zinc-500 ' +
  'transition-colors hover:bg-white/[0.07] focus:border-primary/60 focus:bg-white/[0.08] focus:outline-none focus:ring-4 focus:ring-primary/15 disabled:opacity-60';

export const selectStyles =
  'h-9 cursor-pointer rounded-full border border-white/10 bg-white/[0.06] pl-4 pr-8 text-sm font-medium text-white ' +
  'transition-colors hover:bg-white/[0.1] focus:border-primary/60 focus:outline-none focus:ring-4 focus:ring-primary/15';

export const labelStyles = 'mb-1.5 block text-sm font-medium text-white';

export function Button({
  variant,
  size,
  className,
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <button type={type} className={cn(buttonStyles(variant, size), className)} {...props} />;
}

/** iOS-style segmented control with a sliding thumb. */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string;
  options: ReadonlyArray<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  const index = Math.max(0, options.findIndex((option) => option.value === value));

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn('relative inline-grid rounded-full border border-white/[0.06] bg-white/[0.06] p-1', className)}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-1 left-1 rounded-full bg-white/[0.14] shadow-[0_1px_8px_rgba(0,0,0,0.35)] ring-1 ring-white/10 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]"
        style={{ width: `calc((100% - 0.5rem) / ${options.length})`, transform: `translateX(${index * 100}%)` }}
      />
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          onClick={() => onChange(option.value)}
          className={cn(
            'relative z-10 h-8 rounded-full px-4 text-sm font-medium transition-colors active:scale-[0.98]',
            option.value === value ? 'text-white' : 'text-zinc-400 hover:text-white',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function FieldError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="mt-1.5 text-sm text-destructive">
      {children}
    </p>
  );
}

export function FormNotice({ tone, children }: { tone: 'error' | 'success'; children?: ReactNode }) {
  if (!children) return null;
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'rounded-2xl border px-4 py-2.5 text-sm',
        tone === 'error'
          ? 'border-destructive/40 bg-destructive/10 text-destructive'
          : 'border-primary/40 bg-primary/10 text-white',
      )}
    >
      {children}
    </p>
  );
}

export function Chip({
  tone = 'neutral',
  children,
}: {
  tone?: 'neutral' | 'primary' | 'outline' | 'cyan' | 'amber';
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        tone === 'primary' && 'bg-primary/15 text-primary ring-1 ring-primary/30',
        tone === 'cyan' && 'bg-cyan-400/10 text-cyan-300 ring-1 ring-cyan-400/25',
        tone === 'amber' && 'bg-amber-400/10 text-amber-300 ring-1 ring-amber-400/25',
        tone === 'outline' && 'border border-white/10 text-zinc-300',
        tone === 'neutral' && 'bg-white/[0.08] text-zinc-300',
      )}
    >
      {children}
    </span>
  );
}
