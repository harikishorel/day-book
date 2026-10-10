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
