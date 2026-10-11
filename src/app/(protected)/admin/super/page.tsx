import type { Metadata } from 'next';
import { asc, desc, eq } from 'drizzle-orm';
import { AssignMemberForm, CreateOrgButton, MemberControls, type UserOption } from '@/components/admin-controls';
import { Chip } from '@/components/ui';
import { organizationMembers, organizations, users } from '@/db/schema';
import { db } from '@/lib/db';
import { requireSuperAdmin } from '@/lib/session';
import { formatLongDate } from '@/lib/utils';

export const metadata: Metadata = { title: 'Administration' };

export default async function SuperAdminPage() {
  // The middleware checks the JWT; this re-checks the database, which is authoritative.
  await requireSuperAdmin();

  const [userRows, orgRows, memberRows] = await Promise.all([
    db
      .select({ id: users.id, email: users.email, name: users.name, role: users.role, createdAt: users.createdAt })
      .from(users)
      .orderBy(desc(users.createdAt))
      .limit(500),
    db.select().from(organizations).orderBy(asc(organizations.name)),
    db
      .select({
        organizationId: organizationMembers.organizationId,
        userId: organizationMembers.userId,
        role: organizationMembers.role,
        name: users.name,
        email: users.email,
      })
      .from(organizationMembers)
      .innerJoin(users, eq(organizationMembers.userId, users.id))
      .orderBy(asc(users.email)),
  ]);

  const userOptions: UserOption[] = [...userRows]
    .sort((a, b) => a.email.localeCompare(b.email))
    .map((u) => ({ id: u.id, label: u.name ? `${u.name} (${u.email})` : u.email }));

  const orgCountByUser = new Map<string, number>();
  for (const member of memberRows) {
    orgCountByUser.set(member.userId, (orgCountByUser.get(member.userId) ?? 0) + 1);
  }

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Administration</h1>
          <p className="mt-1 max-w-xl text-muted-foreground">
            Create organizations and decide who administers them. Personal journals are not readable from this
            page, or from anywhere else.
          </p>
        </div>
        <CreateOrgButton users={userOptions} />
      </div>

      {orgRows.length > 0 && (
        <section aria-labelledby="assign-heading" className="rounded-3xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.36)] p-6">
          <h2 id="assign-heading" className="mb-4 text-lg font-semibold">
            Assign an org admin or member
          </h2>
          <AssignMemberForm orgs={orgRows.map((o) => ({ id: o.id, name: o.name }))} users={userOptions} />
        </section>
      )}

      <section aria-labelledby="orgs-heading" className="space-y-4">
        <h2 id="orgs-heading" className="text-lg font-semibold">
          Organizations
        </h2>

        {orgRows.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/[0.12] bg-white/[0.02] p-8">
            <p className="font-medium">No organizations yet</p>
            <p className="mt-1 text-muted-foreground">
              Use New organization to create one. People you add will see it in their workspace menu.
            </p>
          </div>
        ) : (
          orgRows.map((org) => {
            const members = memberRows.filter((m) => m.organizationId === org.id);
            return (
              <article key={org.id} className="rounded-3xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.36)]">
                <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border px-5 py-3">
                  <h3 className="font-semibold">{org.name}</h3>
                  <p className="text-sm text-muted-foreground">Created {formatLongDate(org.createdAt.toISOString().slice(0, 10))}</p>
                </header>
                {members.length === 0 ? (
                  <p className="px-5 py-4 text-sm text-muted-foreground">No members yet.</p>
                ) : (
                  <ul className="divide-y divide-border">
                    {members.map((member) => {
                      const label = member.name || member.email;
                      return (
                        <li key={member.userId} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                          <div className="min-w-0">
                            <p className="truncate font-medium">{label}</p>
                            {member.name && <p className="truncate text-sm text-muted-foreground">{member.email}</p>}
                          </div>
                          <MemberControls
                            organizationId={org.id}
                            userId={member.userId}
                            role={member.role}
                            label={label}
                          />
                        </li>
                      );
                    })}
                  </ul>
                )}
              </article>
            );
          })
        )}
      </section>

      <section aria-labelledby="users-heading" className="space-y-4">
        <h2 id="users-heading" className="text-lg font-semibold">
          Registered users ({userRows.length})
        </h2>
        <div className="overflow-x-auto rounded-3xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.36)]">
          <table className="w-full min-w-xl text-left text-sm">
            <thead className="border-b border-border text-muted-foreground">
              <tr>
                <th scope="col" className="px-5 py-3 font-medium">User</th>
                <th scope="col" className="px-5 py-3 font-medium">Platform role</th>
                <th scope="col" className="px-5 py-3 font-medium">Organizations</th>
                <th scope="col" className="px-5 py-3 font-medium">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {userRows.map((u) => (
                <tr key={u.id}>
                  <td className="px-5 py-3">
                    <p className="font-medium">{u.name || u.email}</p>
                    {u.name && <p className="text-muted-foreground">{u.email}</p>}
                  </td>
                  <td className="px-5 py-3">
                    {u.role === 'SUPER_ADMIN' ? <Chip tone="primary">Super admin</Chip> : <Chip>User</Chip>}
                  </td>
                  <td className="px-5 py-3 tabular-nums">{orgCountByUser.get(u.id) ?? 0}</td>
                  <td className="px-5 py-3 text-muted-foreground">
                    {formatLongDate(u.createdAt.toISOString().slice(0, 10))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-muted-foreground">
          Super admin is granted directly in the database and cannot be changed from this page.
        </p>
      </section>
    </div>
  );
}
