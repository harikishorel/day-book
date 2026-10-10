export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidISODate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

/** "Today" as YYYY-MM-DD in APP_TIMEZONE (default UTC). Server-side only. */
export function todayISO(timeZone: string = process.env.APP_TIMEZONE || 'UTC'): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(startISO: string, endISO: string): number {
  const ms = Date.parse(`${endISO}T00:00:00Z`) - Date.parse(`${startISO}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
}

export function firstOfMonth(iso: string): string {
  return `${iso.slice(0, 8)}01`;
}

const longDate = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});
const shortDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const weekdayShortFmt = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' });
const weekdayLongFmt = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' });
const monthYearFmt = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });

const at = (iso: string) => new Date(`${iso}T00:00:00Z`);

export const formatLongDate = (iso: string) => longDate.format(at(iso));
export const formatShortDate = (iso: string) => shortDate.format(at(iso));
export const weekdayShort = (iso: string) => weekdayShortFmt.format(at(iso));
export const weekdayLong = (iso: string) => weekdayLongFmt.format(at(iso));
export const monthYear = (iso: string) => monthYearFmt.format(at(iso));
export const dayOfMonth = (iso: string) => String(Number(iso.slice(8, 10)));

export const formatNumber = (n: number) => new Intl.NumberFormat('en-US').format(n);

export function dashboardHref(date: string, moduleName?: string | null): string {
  const params = new URLSearchParams({ date });
  if (moduleName) params.set('module', moduleName);
  return `/dashboard?${params.toString()}`;
}
