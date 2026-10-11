export const USER_ROLES = ['SUPER_ADMIN', 'USER'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ORG_ROLES = ['ORG_ADMIN', 'ORG_MEMBER'] as const;
export type OrgRole = (typeof ORG_ROLES)[number];

export const ENTRY_SCOPES = ['PERSONAL', 'OFFICIAL'] as const;
export type EntryScope = (typeof ENTRY_SCOPES)[number];

export const QUERY_TYPES = ['PERSONAL_SUMMARY', 'MODULE_ANALYTICS'] as const;
export type QueryType = (typeof QUERY_TYPES)[number];

export const QUERY_STATUSES = ['SUCCESS', 'FAILED'] as const;
export type QueryStatus = (typeof QUERY_STATUSES)[number];

export const THEMES = ['emerald', 'indigo', 'amber', 'zinc'] as const;
export type Theme = (typeof THEMES)[number];
export const DEFAULT_THEME: Theme = 'emerald';
export const THEME_STORAGE_KEY = 'daybook-theme';

export const PERSONAL_WORKSPACE_ID = 'personal' as const;
export const WORKSPACE_COOKIE = 'daybook-workspace';

export const MODULE_SUGGESTIONS = ['Frontend', 'Backend', 'DevOps', 'Design', 'QA', 'Product'];

export const MAX_ENTRY_CHARS = 200_000;
export const MAX_RANGE_DAYS = 366;
