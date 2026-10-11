import type { EntryScope, OrgRole } from './constants';

export type PersonalWorkspace = {
  kind: 'PERSONAL';
  id: 'personal';
  label: string;
  organizationId: null;
  orgRole: null;
};

export type OrgWorkspace = {
  kind: 'OFFICIAL';
  id: string;
  label: string;
  organizationId: string;
  orgRole: OrgRole;
};

export type Workspace = PersonalWorkspace | OrgWorkspace;

export type EntryView = {
  id: string;
  content: string;
  entryDate: string;
  scope: EntryScope;
  moduleName: string | null;
  authorName: string;
  isMine: boolean;
  createdAt: string;
};

/** Entries by day, split by scope and module. Drives the glowing dots without loading entry bodies. */
export type DaySummary = {
  personal: number;
  official: number;
  /** Official entries per module name ('' = no module). */
  modules: Record<string, number>;
};

/** One row of the aggregated activity query (one day, one scope, one module). */
export type ActivityRow = {
  date: string;
  scope: EntryScope;
  moduleName: string | null;
  count: number;
};

/** Server-rendered entries used to warm the client cache before the first paint. */
export type CalendarSeed = {
  /** Inclusive date window the entries cover (whole months). */
  from: string;
  to: string;
  entries: EntryView[];
};
