'use client';

import { useTheme } from '@/components/theme-provider';
import { THEMES, type Theme } from '@/lib/constants';
import { cn } from '@/lib/utils';

const LABELS: Record<Theme, { name: string; hint: string }> = {
  emerald: { name: 'Emerald', hint: 'Fresh mint glow' },
  indigo: { name: 'Indigo', hint: 'Soft periwinkle' },
  amber: { name: 'Amber', hint: 'Warm golden light' },
  zinc: { name: 'Zinc', hint: 'Quiet graphite' },
};

export function ThemePicker() {
  const { theme, setTheme } = useTheme();

  return (
    <div role="radiogroup" aria-label="Colour theme" className="grid gap-3 sm:grid-cols-2">
      {THEMES.map((value) => {
        const selected = theme === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => setTheme(value)}
            className={cn(
              'flex items-center gap-3 rounded-2xl border p-3 text-left transition-[color,background-color,border-color,box-shadow,scale,filter] duration-150 ease-out active:scale-[0.98]',
              selected ? 'border-primary/60 bg-white/[0.04] ring-4 ring-primary/15' : 'border-white/10 hover:bg-white/[0.06]',
            )}
          >
            {/* The wrapper carries its own data-theme, so it paints with that theme's palette. */}
            <span
              data-theme={value}
              aria-hidden="true"
              className="flex h-12 w-16 shrink-0 flex-col justify-between rounded-xl border border-white/10 bg-background p-1.5"
            >
              <span className="h-2 w-8 rounded-full bg-primary" />
              <span className="h-1.5 w-11 rounded-full bg-muted-foreground/40" />
              <span className="h-1.5 w-6 rounded-full bg-border" />
            </span>
            <span>
              <span className="block font-medium">{LABELS[value].name}</span>
              <span className="block text-sm text-muted-foreground">{LABELS[value].hint}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
