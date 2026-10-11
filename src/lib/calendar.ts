import type { DaySummary, EntryView } from '@/lib/types';
import { addDays, firstOfMonth, weekdayLong } from '@/lib/utils';

/*
 * Pure date helpers for the calendar. Everything works on "YYYY-MM-DD" strings in UTC so the
 * server render and the client render always agree (no locale or time-zone surprises).
 */

export const CALENDAR_VIEWS = ['day', 'week', 'month', 'year'] as const;
export type CalendarView = (typeof CALENDAR_VIEWS)[number];
export const DEFAULT_CALENDAR_VIEW: CalendarView = 'day';

export const CALENDAR_MIN_YEAR = 2020;
export const CALENDAR_MAX_YEAR = 2035;

/** 0 = weeks start on Sunday, 1 = Monday. */
export const WEEK_STARTS_ON: 0 | 1 = 0;

export function isCalendarView(value: unknown): value is CalendarView {
  return typeof value === 'string' && (CALENDAR_VIEWS as readonly string[]).includes(value);
}

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;
export const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

const rotate = <T,>(items: readonly T[]): T[] => [...items.slice(WEEK_STARTS_ON), ...items.slice(0, WEEK_STARTS_ON)];
export const WEEKDAY_SHORT = rotate(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
export const WEEKDAY_NARROW = rotate(['S', 'M', 'T', 'W', 'T', 'F', 'S']);

const pad = (n: number) => String(n).padStart(2, '0');

/** `month` is 1-12. */
export const isoFrom = (year: number, month: number, day: number) =>
  `${String(year).padStart(4, '0')}-${pad(month)}-${pad(day)}`;
export const yearOf = (iso: string) => Number(iso.slice(0, 4));
/** 1-12 */
export const monthOf = (iso: string) => Number(iso.slice(5, 7));
export const dayOf = (iso: string) => Number(iso.slice(8, 10));
/** "YYYY-MM" */
export const monthKey = (iso: string) => iso.slice(0, 7);

export const daysInMonth = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();
export const lastOfMonth = (iso: string) => isoFrom(yearOf(iso), monthOf(iso), daysInMonth(yearOf(iso), monthOf(iso)));

/** Moves by whole months, clamping the day ("Jan 31" + 1 month = "Feb 28"). */
export function addMonths(iso: string, delta: number): string {
  const total = yearOf(iso) * 12 + (monthOf(iso) - 1) + delta;
  const year = Math.floor(total / 12);
  const month = (total % 12) + 1;
  return isoFrom(year, month, Math.min(dayOf(iso), daysInMonth(year, month)));
}
export const addYears = (iso: string, delta: number) => addMonths(iso, delta * 12);

export function startOfWeek(iso: string): string {
  const weekday = new Date(`${iso}T00:00:00Z`).getUTCDay();
  return addDays(iso, -((weekday - WEEK_STARTS_ON + 7) % 7));
}
export const weekDays = (iso: string): string[] => {
  const start = startOfWeek(iso);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
};

/** The 42 cells (6 weeks) of the month grid that contains `iso`. */
export function monthGrid(iso: string): string[] {
  const start = startOfWeek(firstOfMonth(iso));
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

/** Year-view mini grid: 42 slots, `null` for the blanks before and after the month. */
export function miniMonthGrid(year: number, month: number): Array<string | null> {
  const lead = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() - WEEK_STARTS_ON + 7) % 7;
  const total = daysInMonth(year, month);
  return Array.from({ length: 42 }, (_, i) => {
    const day = i - lead + 1;
    return day >= 1 && day <= total ? isoFrom(year, month, day) : null;
  });
}

/** Month keys ("YYYY-MM") for the month containing `iso` and `radius` months either side. */
export function monthsAround(iso: string, radius = 1): string[] {
  const base = firstOfMonth(iso);
  return Array.from({ length: radius * 2 + 1 }, (_, i) => monthKey(addMonths(base, i - radius)));
}

export function viewTitle(view: CalendarView, date: string): { primary: string; secondary: string } {
  const year = yearOf(date);
  const month = monthOf(date);
  switch (view) {
    case 'day':
      return { primary: `${weekdayLong(date)}, ${MONTH_NAMES[month - 1]} ${dayOf(date)}`, secondary: String(year) };
    case 'week': {
      const days = weekDays(date);
      const first = days[0] as string;
      const last = days[6] as string;
      const [ma, mb] = [monthOf(first), monthOf(last)];
      const [ya, yb] = [yearOf(first), yearOf(last)];
      if (ya !== yb) {
        return {
          primary: `${MONTH_SHORT[ma - 1]} ${dayOf(first)}, ${ya} – ${MONTH_SHORT[mb - 1]} ${dayOf(last)}`,
          secondary: String(yb),
        };
      }
      return {
        primary:
          ma === mb
            ? `${MONTH_SHORT[ma - 1]} ${dayOf(first)} – ${dayOf(last)}`
            : `${MONTH_SHORT[ma - 1]} ${dayOf(first)} – ${MONTH_SHORT[mb - 1]} ${dayOf(last)}`,
        secondary: String(ya),
      };
    }
    case 'month':
      return { primary: MONTH_NAMES[month - 1] as string, secondary: String(year) };
    case 'year':
      return { primary: String(year), secondary: '' };
  }
}

/* ---------- Entry presentation helpers ---------- */

export const filterByModule = (entries: EntryView[], moduleFilter?: string): EntryView[] =>
  moduleFilter ? entries.filter((entry) => entry.moduleName === moduleFilter) : entries;

/** Counts for the dots on a day, honouring the module filter. */
export function effectiveCounts(summary: DaySummary | undefined, moduleFilter?: string): { personal: number; official: number } {
  if (!summary) return { personal: 0, official: 0 };
  if (moduleFilter) return { personal: 0, official: summary.modules[moduleFilter] ?? 0 };
  return { personal: summary.personal, official: summary.official };
}

/** 0 = nothing, 1 = a single note, 2 = a few, 3 = a busy day. Drives dot intensity. */
export const densityLevel = (count: number): 0 | 1 | 2 | 3 => (count >= 4 ? 3 : count >= 2 ? 2 : count >= 1 ? 1 : 0);

export const entryCountLabel = (count: number) => `${count} ${count === 1 ? 'entry' : 'entries'}`;

/** One-line plain-text preview of a Markdown entry. */
export function plainPreview(markdown: string, max = 180): string {
  const text = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}(?:#{1,6}|[-*+>]|\d+\.)\s+/gm, '')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

/* ---------- Clock helpers (deterministic on server and client) ---------- */

const formatters = new Map<string, Intl.DateTimeFormat>();

function clockFormatter(timeZone: string): Intl.DateTimeFormat {
  const cached = formatters.get(timeZone);
  if (cached) return cached;
  let formatter: Intl.DateTimeFormat;
  try {
    formatter = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', hour: 'numeric', minute: 'numeric' });
  } catch {
    formatter = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', hourCycle: 'h23', hour: 'numeric', minute: 'numeric' });
  }
  formatters.set(timeZone, formatter);
  return formatter;
}

/** Hour (0-23) and minute of an instant in the given IANA time zone. */
export function zonedHourMinute(iso: string, timeZone: string): { hour: number; minute: number } {
  const parts = clockFormatter(timeZone).formatToParts(new Date(iso));
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);
  return { hour: read('hour') % 24, minute: read('minute') };
}

// Built by hand instead of toLocaleTimeString: ICU versions disagree about the space before AM/PM,
// which would trigger hydration mismatches between Node and the browser.
export function formatClock(hour: number, minute: number): string {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:${pad(minute)} ${hour < 12 ? 'AM' : 'PM'}`;
}
export function formatHourLabel(hour: number): string {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12} ${hour < 12 ? 'AM' : 'PM'}`;
}
