import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type ButtonVariant = 'primary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md';

/**
 * Press feedback. Lists the properties that change on hover/press instead of `transition-all`, so a hover
 * never animates layout, filters or backdrop-filter on the element (or re-rasterises blurred ancestors).
 * Tailwind v4 scales via the `scale` property, which is why it is listed.
 */
export const pressable =
  'transition-[color,background-color,border-color,box-shadow,scale,filter] duration-150 ease-out active:scale-[0.98]';

/** Flat variant of glassCard for big in-page panels: nothing scrolls behind them, so blur would only cost paint time. */
export const surfaceCard = 'bg-white/[0.03] border border-white/[0.08] shadow-[0_8px_32px_rgba(0,0,0,0.36)] rounded-3xl';

/** The glass panel used for top-level surfaces. Nest plain `bg-white/[0.04]` cards inside it, not more blur. */
export const glassCard =
  'backdrop-blur-2xl bg-white/[0.03] border border-white/[0.08] shadow-[0_8px_32px_rgba(0,0,0,0.36)] rounded-3xl';

export function buttonStyles(variant: ButtonVariant = 'primary', size: ButtonSize = 'md'): string {
  return cn(
    'inline-flex items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap select-none',
    pressable,
    'disabled:pointer-events-none disabled:opacity-50',
    // 44px tall on phones (touch target), back to the compact sizes from 640px.
    size === 'sm' ? 'h-11 px-4 text-sm sm:h-8' : 'h-11 px-5 text-sm sm:h-10',
    variant === 'primary' && 'bg-primary text-primary-foreground shadow-lg shadow-primary/20 hover:brightness-110',
    variant === 'outline' && 'border border-white/10 bg-white/[0.05] text-white hover:bg-white/[0.1]',
    variant === 'ghost' && 'text-zinc-300 hover:bg-white/[0.08] hover:text-white',
    variant === 'danger' && 'bg-destructive text-white hover:brightness-110',
  );
}

export const inputStyles =
  // text-base on phones: iOS zooms the page when a focused field is smaller than 16px.
  'h-11 w-full rounded-full border border-white/10 bg-white/[0.05] px-4 text-base text-white placeholder:text-zinc-500 sm:h-10 sm:text-sm ' +
  'transition-colors hover:bg-white/[0.07] focus:border-primary/60 focus:bg-white/[0.08] focus:outline-none focus:ring-4 focus:ring-primary/15 disabled:opacity-60';

export const textareaStyles =
  'w-full rounded-3xl border border-white/10 bg-white/[0.05] px-4 py-3 text-base text-white placeholder:text-zinc-500 sm:text-sm ' +
  'transition-colors hover:bg-white/[0.07] focus:border-primary/60 focus:bg-white/[0.08] focus:outline-none focus:ring-4 focus:ring-primary/15 disabled:opacity-60';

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
            'relative z-10 h-11 rounded-full px-4 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 sm:h-8',
            pressable,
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

/** The one chevron every dropdown uses, so the arrow always sits in the same place. */
export function ChevronDown({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M5 8l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * The round number behind every calendar day (calendar views and the date picker share it).
 * Selected = filled accent, today = accent ring, otherwise plain. Hover is only added when `interactive`,
 * and only to this circle, so it never bleeds into neighbouring cells.
 */
export function dayChipStyles({
  size = 'md',
  isSelected = false,
  isToday = false,
  muted = false,
  interactive = false,
}: {
  size?: 'sm' | 'md' | 'lg';
  isSelected?: boolean;
  isToday?: boolean;
  muted?: boolean;
  interactive?: boolean;
}): string {
  return cn(
    'inline-flex shrink-0 items-center justify-center rounded-full font-medium tabular-nums',
    size === 'sm' && 'size-6 text-[11px]',
    size === 'md' && 'size-8 text-sm',
    size === 'lg' && 'size-10 text-sm sm:size-9', // 7 x 40px + padding is the widest the picker can be on a 320px phone
    isSelected
      ? 'bg-primary font-semibold text-primary-foreground shadow-[0_0_16px_-2px_hsl(var(--primary)/0.55)]'
      : isToday
        ? 'font-semibold text-primary ring-1 ring-primary/50'
        : muted
          ? 'text-zinc-600'
          : 'text-zinc-200',
    interactive && pressable,
    interactive && (isSelected ? 'hover:brightness-110' : 'hover:bg-white/[0.1]'),
    interactive && 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40',
  );
}
