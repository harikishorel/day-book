import Link from 'next/link';
import { addDays, cn, dashboardHref, dayOfMonth, monthYear, weekdayShort } from '@/lib/utils';

const WINDOW = 3; // days shown either side of the selected day

export function DateStrip({
  selected,
  today,
  counts,
  moduleName,
}: {
  selected: string;
  today: string;
  counts: Record<string, number>;
  moduleName?: string;
}) {
  const days = Array.from({ length: WINDOW * 2 + 1 }, (_, i) => addDays(selected, i - WINDOW));
  const arrow = 'inline-flex size-9 shrink-0 items-center justify-center rounded-md border border-border bg-card hover:bg-muted';

  return (
    <nav aria-label="Choose a day" className="flex flex-wrap items-center gap-3">
      <Link
        href={dashboardHref(addDays(selected, -7), moduleName)}
        scroll={false}
        aria-label="Previous week"
        className={arrow}
      >
        <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M12 5l-5 5 5 5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Link>

      <ul className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto">
        {days.map((day) => {
          const isSelected = day === selected;
          const total = counts[day] ?? 0;
          return (
            <li key={day} className="min-w-14 flex-1">
              <Link
                href={dashboardHref(day, moduleName)}
                scroll={false}
                aria-current={isSelected ? 'date' : undefined}
                aria-label={`${weekdayShort(day)} ${dayOfMonth(day)}, ${total} ${total === 1 ? 'entry' : 'entries'}`}
                className={cn(
                  'flex flex-col items-center rounded-md border px-2 py-2 transition-colors',
                  isSelected
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card hover:bg-muted',
                )}
              >
                <span className={cn('text-xs', isSelected ? 'opacity-80' : 'text-muted-foreground')}>
                  {weekdayShort(day)}
                </span>
                <span className="text-xl font-semibold leading-tight tabular-nums">{dayOfMonth(day)}</span>
                <span className="mt-1 flex h-1.5 gap-0.5" aria-hidden="true">
                  {Array.from({ length: Math.min(total, 3) }, (_, i) => (
                    <span key={i} className={cn('size-1.5 rounded-full', isSelected ? 'bg-primary-foreground' : 'bg-primary')} />
                  ))}
                </span>
                {day === today && <span className="sr-only">Today</span>}
              </Link>
            </li>
          );
        })}
      </ul>

      <Link
        href={dashboardHref(addDays(selected, 7), moduleName)}
        scroll={false}
        aria-label="Next week"
        className={arrow}
      >
        <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M8 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Link>

      <div className="flex w-full items-center justify-between text-sm text-muted-foreground sm:ml-1 sm:w-auto sm:flex-col sm:items-start sm:gap-0.5">
        <span>{monthYear(selected)}</span>
        {selected !== today && (
          <Link href={dashboardHref(today, moduleName)} scroll={false} className="text-foreground underline underline-offset-4">
            Jump to today
          </Link>
        )}
      </div>
    </nav>
  );
}
