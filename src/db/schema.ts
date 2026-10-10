import { sql } from 'drizzle-orm';
import {
  date,
  index,
  int,
  mediumtext,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/mysql-core';
// Relative import on purpose: drizzle-kit loads this file without the "@/" alias.
import { ENTRY_SCOPES, ORG_ROLES, QUERY_STATUSES, QUERY_TYPES, USER_ROLES } from '../lib/constants';

const uuidPk = () =>
  varchar('id', { length: 36 })
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

const createdAt = () => timestamp('created_at').notNull().default(sql`CURRENT_TIMESTAMP`);

export const users = mysqlTable('users', {
  id: uuidPk(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  name: varchar('name', { length: 255 }),
  image: text('image'),
  // NULL until the person sets one in /settings (Google sign-ups start without a password).
  passwordHash: varchar('password_hash', { length: 255 }),
  role: varchar('role', { length: 50, enum: USER_ROLES }).notNull().default('USER'),
  createdAt: createdAt(),
});

export const organizations = mysqlTable('organizations', {
  id: uuidPk(),
  name: varchar('name', { length: 255 }).notNull(),
  createdAt: createdAt(),
});

export const organizationMembers = mysqlTable(
  'organization_members',
  {
    id: uuidPk(),
    organizationId: varchar('organization_id', { length: 36 })
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    userId: varchar('user_id', { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: varchar('role', { length: 50, enum: ORG_ROLES }).notNull().default('ORG_MEMBER'),
  },
  (t) => [
    uniqueIndex('org_members_org_user_uq').on(t.organizationId, t.userId),
    index('org_members_user_idx').on(t.userId),
  ],
);

export const diaryEntries = mysqlTable(
  'diary_entries',
  {
    id: uuidPk(),
    userId: varchar('user_id', { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    scope: varchar('scope', { length: 20, enum: ENTRY_SCOPES }).notNull().default('PERSONAL'),
    organizationId: varchar('organization_id', { length: 36 }).references(() => organizations.id),
    moduleName: varchar('module_name', { length: 100 }),
    content: mediumtext('content').notNull(),
    entryDate: date('entry_date', { mode: 'string' }).notNull(),
    createdAt: createdAt(),
  },
  // Deliberately no unique (user_id, entry_date): several notes per day are allowed.
  (t) => [
    index('diary_user_scope_date_idx').on(t.userId, t.scope, t.entryDate),
    index('diary_org_scope_date_idx').on(t.organizationId, t.scope, t.entryDate),
  ],
);

export const aiQueryLogs = mysqlTable(
  'ai_query_logs',
  {
    id: uuidPk(),
    userId: varchar('user_id', { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    organizationId: varchar('organization_id', { length: 36 }).references(() => organizations.id),
    queryType: varchar('query_type', { length: 50, enum: QUERY_TYPES }).notNull(),
    userPrompt: text('user_prompt').notNull(),
    systemPrompt: text('system_prompt'),
    rawResponse: text('raw_response').notNull(),
    modelName: varchar('model_name', { length: 100 }).notNull(),
    promptTokens: int('prompt_tokens').notNull().default(0),
    completionTokens: int('completion_tokens').notNull().default(0),
    totalTokens: int('total_tokens').notNull().default(0),
    executionTimeMs: int('execution_time_ms'),
    status: varchar('status', { length: 20, enum: QUERY_STATUSES }).notNull().default('SUCCESS'),
    errorMessage: text('error_message'),
    createdAt: createdAt(),
  },
  (t) => [index('ai_logs_user_created_idx').on(t.userId, t.createdAt)],
);

export type User = typeof users.$inferSelect;
export type Organization = typeof organizations.$inferSelect;
export type OrganizationMember = typeof organizationMembers.$inferSelect;
export type DiaryEntry = typeof diaryEntries.$inferSelect;
export type AiQueryLog = typeof aiQueryLogs.$inferSelect;
