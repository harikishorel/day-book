import 'server-only';
import { and, asc, eq, gte, isNotNull, lte, sql, type SQL } from 'drizzle-orm';
import { diaryEntries, users } from '@/db/schema';
import { db } from '@/lib/db';
import type { EntryView, Workspace } from '@/lib/types';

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

export async function getEntriesForDay(
  userId: string,
  workspace: Workspace,
  date: string,
  moduleName?: string,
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
    .where(
      and(
        visibility(userId, workspace),
        eq(diaryEntries.entryDate, date),
        moduleName ? eq(diaryEntries.moduleName, moduleName) : undefined,
      ),
    )
    .orderBy(asc(diaryEntries.createdAt))
    .limit(100);

  return rows.map((row) => ({
    id: row.id,
    content: row.content,
    entryDate: row.entryDate,
    scope: row.scope,
    moduleName: row.moduleName,
    authorName: row.authorName || row.authorEmail.split('@')[0] || row.authorEmail,
    isMine: row.authorId === userId,
    createdAt: row.createdAt.toISOString(),
  }));
}

/** Entry counts per day, used for the dots on the date strip. */
export async function getDayCounts(
  userId: string,
  workspace: Workspace,
  from: string,
  to: string,
  moduleName?: string,
): Promise<Record<string, number>> {
  const rows = await db
    .select({ date: diaryEntries.entryDate, total: sql<number>`count(*)` })
    .from(diaryEntries)
    .where(
      and(
        visibility(userId, workspace),
        gte(diaryEntries.entryDate, from),
        lte(diaryEntries.entryDate, to),
        moduleName ? eq(diaryEntries.moduleName, moduleName) : undefined,
      ),
    )
    .groupBy(diaryEntries.entryDate);

  return Object.fromEntries(rows.map((row) => [row.date, Number(row.total)]));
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
