'use client';

import { createContext, useContext } from 'react';
import { createStore, useStore, type StoreApi } from 'zustand';
import { addMonths, lastOfMonth, monthKey } from '@/lib/calendar';
import type { ActivityRow, CalendarSeed, DaySummary, EntryView } from '@/lib/types';
import { firstOfMonth } from '@/lib/utils';

/*
 * In-memory calendar cache.
 *
 *  entries      full entries, indexed by "YYYY-MM-DD"  -> day and week views read entries[date]
 *  summaries    per-day counts by scope and module    -> month and year dots read summaries[date]
 *  loadedMonths / loadedYears record what has been fetched, so a request is only made for data
 *  that is genuinely missing. Navigating inside the loaded window never touches the network.
 *
 * One store is created per <AppleCalendarStudio> (via context), which keeps server renders from
 * sharing state between requests.
 */

export type CalendarState = {
  entries: Record<string, EntryView[]>;
  summaries: Record<string, DaySummary>;
  loadedMonths: Record<string, true>;
  loadedYears: Record<string, true>;
  pending: number;
  error: string | null;
  /** Bumped by invalidate()/retry() so effects that depend on the cache re-run. */
  epoch: number;
};

export type CalendarActions = {
  /** Replace a window of the cache with fresh server data. */
  seed: (seed: CalendarSeed) => void;
  /** Fetch whichever of the given "YYYY-MM" months are not cached yet (one request). */
  loadMonths: (months: string[]) => Promise<void>;
  /** Fetch per-day activity for whichever of the given years are not cached yet. */
  loadYears: (years: number[]) => Promise<void>;
  upsertEntry: (entry: EntryView) => void;
  /** Mark everything stale. Cached data stays on screen until the refetch lands. */
  invalidate: () => void;
  retry: () => void;
};

export type CalendarStore = CalendarState & CalendarActions;
export type CalendarStoreApi = StoreApi<CalendarStore>;

type Cache = Pick<CalendarState, 'entries' | 'summaries' | 'loadedMonths'>;

const emptySummary = (): DaySummary => ({ personal: 0, official: 0, modules: {} });

function tally(summary: DaySummary, scope: 'PERSONAL' | 'OFFICIAL', moduleName: string | null, count: number) {
  if (scope === 'PERSONAL') {
    summary.personal += count;
  } else {
    summary.official += count;
    const key = moduleName ?? '';
    summary.modules[key] = (summary.modules[key] ?? 0) + count;
  }
}

function summarize(list: EntryView[]): DaySummary {
  const summary = emptySummary();
  for (const entry of list) tally(summary, entry.scope, entry.moduleName, 1);
  return summary;
}

/** Copy of `record` without the keys inside [from, to]. */
function outsideRange<T>(record: Record<string, T>, from: string, to: string): Record<string, T> {
  const out: Record<string, T> = {};
  for (const key of Object.keys(record)) if (key < from || key > to) out[key] = record[key] as T;
  return out;
}

function monthKeysBetween(from: string, to: string): string[] {
  const keys: string[] = [];
  const end = firstOfMonth(to);
  for (let cursor = firstOfMonth(from); cursor <= end; cursor = addMonths(cursor, 1)) keys.push(monthKey(cursor));
  return keys;
}

/** Replaces [from, to] with `incoming` entries and marks the covered months as loaded. */
function withEntries(state: Cache, from: string, to: string, incoming: EntryView[]): Cache {
  const entries = outsideRange(state.entries, from, to);
  for (const entry of incoming) (entries[entry.entryDate] ??= []).push(entry);

  const summaries = outsideRange(state.summaries, from, to);
  for (const [date, list] of Object.entries(entries)) {
    if (date >= from && date <= to) summaries[date] = summarize(list);
  }

  const loadedMonths = { ...state.loadedMonths };
  for (const key of monthKeysBetween(from, to)) loadedMonths[key] = true;
  return { entries, summaries, loadedMonths };
}

/** Writes a year of aggregated activity, but never over months that are held as full entries. */
function withActivity(state: CalendarState, year: number, rows: ActivityRow[]): Pick<CalendarState, 'summaries' | 'loadedYears'> {
  const from = `${String(year).padStart(4, '0')}-01-01`;
  const to = `${String(year).padStart(4, '0')}-12-31`;
  const covered = (date: string) => state.loadedMonths[monthKey(date)] === true;

  const summaries: Record<string, DaySummary> = {};
  for (const [date, summary] of Object.entries(state.summaries)) {
    if (date < from || date > to || covered(date)) summaries[date] = summary;
  }
  const grouped = new Map<string, DaySummary>();
  for (const row of rows) {
    if (covered(row.date)) continue;
    const summary = grouped.get(row.date) ?? emptySummary();
    tally(summary, row.scope, row.moduleName, row.count);
    grouped.set(row.date, summary);
  }
  for (const [date, summary] of grouped) summaries[date] = summary;

  return { summaries, loadedYears: { ...state.loadedYears, [String(year)]: true } };
}

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { headers: { Accept: 'application/json' }, cache: 'no-store' });
  if (response.status === 401) throw new Error('Your session has expired. Sign in again.');
  if (response.status === 409) throw new Error('Your workspace changed in another tab. Reload to continue.');
  if (!response.ok) throw new Error('Entries could not be loaded. Try again.');
  return (await response.json()) as T;
}

const messageOf = (error: unknown) =>
  error instanceof TypeError ? 'You appear to be offline. Try again when you are back online.' : error instanceof Error ? error.message : 'Entries could not be loaded.';

export function createCalendarStore({ workspaceId, seed }: { workspaceId: string; seed: CalendarSeed }): CalendarStoreApi {
  const inflight = new Set<string>();

  const initial: CalendarState = {
    entries: {},
    summaries: {},
    loadedMonths: {},
    loadedYears: {},
    pending: 0,
    error: null,
    epoch: 0,
  };
  Object.assign(initial, withEntries(initial, seed.from, seed.to, seed.entries));

  return createStore<CalendarStore>()((set, get) => ({
    ...initial,

    seed: (next) => set((state) => ({ ...withEntries(state, next.from, next.to, next.entries), error: null })),

    loadMonths: async (months) => {
      const missing = months.filter((month) => !get().loadedMonths[month] && !inflight.has(`m:${month}`));
      if (missing.length === 0) return;

      const sorted = [...missing].sort();
      const from = `${sorted[0]}-01`;
      const to = lastOfMonth(`${sorted[sorted.length - 1]}-01`);
      const keys = missing.map((month) => `m:${month}`);

      keys.forEach((key) => inflight.add(key));
      set((state) => ({ pending: state.pending + 1 }));
      try {
        const query = new URLSearchParams({ ws: workspaceId, from, to });
        const data = await getJson<{ entries: EntryView[] }>(`/api/calendar/entries?${query}`);
        set((state) => ({ ...withEntries(state, from, to, data.entries), error: null }));
      } catch (error) {
        set({ error: messageOf(error) });
      } finally {
        keys.forEach((key) => inflight.delete(key));
        set((state) => ({ pending: state.pending - 1 }));
      }
    },

    loadYears: async (years) => {
      const missing = years.filter((year) => !get().loadedYears[String(year)] && !inflight.has(`y:${year}`));
      await Promise.all(
        missing.map(async (year) => {
          const key = `y:${year}`;
          inflight.add(key);
          set((state) => ({ pending: state.pending + 1 }));
          try {
            const query = new URLSearchParams({ ws: workspaceId, year: String(year) });
            const data = await getJson<{ rows: ActivityRow[] }>(`/api/calendar/activity?${query}`);
            set((state) => ({ ...withActivity(state, year, data.rows), error: null }));
          } catch (error) {
            set({ error: messageOf(error) });
          } finally {
            inflight.delete(key);
            set((state) => ({ pending: state.pending - 1 }));
          }
        }),
      );
    },

    upsertEntry: (entry) =>
      set((state) => {
        const list = [...(state.entries[entry.entryDate] ?? []).filter((item) => item.id !== entry.id), entry].sort((a, b) =>
          a.createdAt.localeCompare(b.createdAt),
        );
        return {
          entries: { ...state.entries, [entry.entryDate]: list },
          summaries: { ...state.summaries, [entry.entryDate]: summarize(list) },
        };
      }),

    invalidate: () => set((state) => ({ loadedMonths: {}, loadedYears: {}, epoch: state.epoch + 1 })),
    retry: () => set((state) => ({ error: null, epoch: state.epoch + 1 })),
  }));
}

export const CalendarStoreContext = createContext<CalendarStoreApi | null>(null);

export function useCalendarStoreApi(): CalendarStoreApi {
  const api = useContext(CalendarStoreContext);
  if (!api) throw new Error('Calendar components must be rendered inside <AppleCalendarStudio>.');
  return api;
}

export function useCalendarStore<T>(selector: (state: CalendarStore) => T): T {
  return useStore(useCalendarStoreApi(), selector);
}
