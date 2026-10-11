import 'server-only';
import { and, asc, eq, gte, isNotNull, lte, sql, type SQL } from 'drizzle-orm';
import { diaryEntries, users } from '@/db/schema';
import type { EntryScope } from '@/lib/constants';
import { db } from '@/lib/db';
import type { ActivityRow, EntryView, Workspace } from '@/lib/types';

/** Safety cap for one range query. A normal three-month window is far below this. */
const MAX_RANGE_ENTRIES = 2_000;

/**
 * The privacy boundary, in one place.
 *  - Personal: only the owner's PERSONAL rows. No role ever widens this.
 *  - Official: scoped to the organization; ORG_ADMIN sees every member's rows,
 *    ORG_MEMBER sees their own.
 */
function visibility(userId: string, workspace: Workspace): SQL | undefined {
  if (workspace.kind === 'PERSONAL') {
    return and(eq(diaryEntries.userId, userId), eq(diaryEntries.scope, 'PERSONAL'));
  }
  const inOrg = and(
    eq(diaryEntries.organizationId, workspace.organizationId),
    eq(diaryEntries.scope, 'OFFICIAL'),
  );
  return workspace.orgRole === 'ORG_ADMIN' ? inOrg : and(inOrg, eq(diaryEntries.userId, userId));
}

type EntryRow = {
  id: string;
  content: string;
  entryDate: string;
  scope: EntryScope;
  moduleName: string | null;
  authorId: string;
  authorName: string | null;
  authorEmail: string;
  createdAt: Date;
};

function toView(row: EntryRow, userId: string): EntryView {
  return {
    id: row.id,
    content: row.content,
    entryDate: row.entryDate,
    scope: row.scope,
    moduleName: row.moduleName,
    authorName: row.authorName || row.authorEmail.split('@')[0] || row.authorEmail,
    isMine: row.authorId === userId,
    createdAt: row.createdAt.toISOString(),
  };
}

/** Every visible entry between two dates (inclusive), oldest first. Powers the client cache. */
export async function getEntriesInRange(
  userId: string,
  workspace: Workspace,
  from: string,
  to: string,
): Promise<EntryView[]> {
  const rows = await db
    .select({
      id: diaryEntries.id,
      content: diaryEntries.content,
      entryDate: diaryEntries.entryDate,
      scope: diaryEntries.scope,
      moduleName: diaryEntries.moduleName,
      authorId: diaryEntries.userId,
      authorName: users.name,
      authorEmail: users.email,
      createdAt: diaryEntries.createdAt,
    })
    .from(diaryEntries)
    .innerJoin(users, eq(diaryEntries.userId, users.id))
    .where(and(visibility(userId, workspace), gte(diaryEntries.entryDate, from), lte(diaryEntries.entryDate, to)))
    .orderBy(asc(diaryEntries.entryDate), asc(diaryEntries.createdAt))
    .limit(MAX_RANGE_ENTRIES);

  return rows.map((row) => toView(row, userId));
}

/** Entry counts per day, scope and module, without the entry bodies. Powers the year view. */
export async function getActivityInRange(
  userId: string,
  workspace: Workspace,
  from: string,
  to: string,
): Promise<ActivityRow[]> {
  const rows = await db
    .select({
      date: diaryEntries.entryDate,
      scope: diaryEntries.scope,
      moduleName: diaryEntries.moduleName,
      total: sql<number>`count(*)`,
    })
    .from(diaryEntries)
    .where(and(visibility(userId, workspace), gte(diaryEntries.entryDate, from), lte(diaryEntries.entryDate, to)))
    .groupBy(diaryEntries.entryDate, diaryEntries.scope, diaryEntries.moduleName);

  return rows.map((row) => ({
    date: row.date,
    scope: row.scope,
    moduleName: row.moduleName,
    count: Number(row.total),
  }));
}

/** Module names already used in an organization workspace (empty for Personal). */
export async function getKnownModules(userId: string, workspace: Workspace): Promise<string[]> {
  if (workspace.kind === 'PERSONAL') return [];

  const rows = await db
    .selectDistinct({ name: diaryEntries.moduleName })
    .from(diaryEntries)
    .where(and(visibility(userId, workspace), isNotNull(diaryEntries.moduleName)))
    .orderBy(asc(diaryEntries.moduleName))
    .limit(50);

  return rows.flatMap((row) => (row.name ? [row.name] : []));
}
