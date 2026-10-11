import { densityLevel, effectiveCounts, type CalendarView } from '@/lib/calendar';
import type { EntryScope } from '@/lib/constants';
import type { DaySummary, EntryView } from '@/lib/types';
import { cn } from '@/lib/utils';

/** Props every calendar view receives from <AppleCalendarStudio>. */
export type ViewProps = {
  date: string;
  today: string;
  moduleFilter?: string;
  timeZone: string;
  isOfficial: boolean;
  showAuthors: boolean;
  onPick: (date: string, view?: CalendarView) => void;
  onOpen: (entry: EntryView, edit: boolean) => void;
};

// Cyan = Personal, amber = Official. Full class names so Tailwind can see them.
const GLOW = {
  PERSONAL: {
    sm: 'bg-cyan-400 shadow-[0_0_6px_1px_rgba(34,211,238,0.7)]',
    md: 'bg-cyan-400 shadow-[0_0_10px_2px_rgba(34,211,238,0.65)]',
  },
  OFFICIAL: {
    sm: 'bg-amber-400 shadow-[0_0_6px_1px_rgba(251,191,36,0.7)]',
    md: 'bg-amber-400 shadow-[0_0_10px_2px_rgba(251,191,36,0.65)]',
  },
} as const;

const LEVEL = { 1: 'opacity-60', 2: 'opacity-85', 3: 'scale-125 opacity-100' } as const;

export function GlowDot({
  scope,
  level,
  size = 'md',
  className,
}: {
  scope: EntryScope;
  level: 1 | 2 | 3;
  size?: 'sm' | 'md';
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn('inline-block shrink-0 rounded-full', size === 'sm' ? 'size-1' : 'size-1.5', GLOW[scope][size], LEVEL[level], className)}
    />
  );
}

/** Glowing indicator dots for one day. Renders nothing when the day is empty. */
export function DayDots({ summary, moduleFilter, size = 'md' }: { summary?: DaySummary; moduleFilter?: string; size?: 'sm' | 'md' }) {
  const { personal, official } = effectiveCounts(summary, moduleFilter);
  if (personal + official === 0) return null;
  return (
    <span className="flex items-center justify-center gap-1" aria-hidden="true">
      {personal > 0 && <GlowDot scope="PERSONAL" level={densityLevel(personal) as 1 | 2 | 3} size={size} />}
      {official > 0 && <GlowDot scope="OFFICIAL" level={densityLevel(official) as 1 | 2 | 3} size={size} />}
    </span>
  );
}

export function ScopeLegend() {
  return (
    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400">
      <span className="inline-flex items-center gap-1.5">
        <GlowDot scope="PERSONAL" level={3} size="sm" /> Personal
      </span>
      <span className="inline-flex items-center gap-1.5">
        <GlowDot scope="OFFICIAL" level={3} size="sm" /> Official
      </span>
      <span>Brighter dots mean a busier day.</span>
    </p>
  );
}

export function EntrySkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading entries" className="space-y-3">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-24 animate-pulse rounded-3xl border border-white/[0.06] bg-white/[0.03]" />
      ))}
    </div>
  );
}
