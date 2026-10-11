'use client';

import { useActionState, useEffect, useRef, useState, useTransition } from 'react';
import {
  assignMember,
  createOrganization,
  removeMember,
  setMemberRole,
} from '@/app/(protected)/admin/super/actions';
import { Modal } from '@/components/modal';
import { SubmitButton } from '@/components/submit-button';
import { Button, FieldError, FormNotice, inputStyles, labelStyles } from '@/components/ui';
import type { ActionState } from '@/lib/action-state';
import { ORG_ROLES, type OrgRole } from '@/lib/constants';

export type UserOption = { id: string; label: string };
export type OrgOption = { id: string; name: string };

const ROLE_TEXT: Record<OrgRole, string> = { ORG_ADMIN: 'Org admin', ORG_MEMBER: 'Member' };

export function CreateOrgButton({ users }: { users: UserOption[] }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setOpen(true)}>New organization</Button>
      {open && (
        <Modal title="New organization" onClose={() => setOpen(false)}>
          {(close) => <CreateOrgForm users={users} close={close} />}
        </Modal>
      )}
    </>
  );
}

function CreateOrgForm({ users, close }: { users: UserOption[]; close: () => void }) {
  const [state, formAction] = useActionState<ActionState, FormData>(createOrganization, {});
  const closed = useRef(false);

  useEffect(() => {
    if (state.ok && !closed.current) {
      closed.current = true;
      close();
    }
  }, [state.ok, close]);

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="org-name" className={labelStyles}>
          Organization name
        </label>
        <input id="org-name" name="name" required maxLength={255} autoFocus className={inputStyles} />
        <FieldError>{state.fieldErrors?.name}</FieldError>
      </div>

      <div>
        <label htmlFor="org-admin" className={labelStyles}>
          First org admin <span className="font-normal text-muted-foreground">(optional)</span>
        </label>
        <select id="org-admin" name="adminUserId" defaultValue="" className={inputStyles}>
          <option value="">Assign later</option>
          {users.map((user) => (
            <option key={user.id} value={user.id}>
              {user.label}
            </option>
          ))}
        </select>
        <FieldError>{state.fieldErrors?.adminUserId}</FieldError>
      </div>

      <FormNotice tone="error">{state.error}</FormNotice>

      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button variant="ghost" onClick={close}>
          Cancel
        </Button>
        <SubmitButton pendingLabel="Creating…">Create organization</SubmitButton>
      </div>
    </form>
  );
}

export function AssignMemberForm({ orgs, users }: { orgs: OrgOption[]; users: UserOption[] }) {
  const [state, formAction] = useActionState<ActionState, FormData>(assignMember, {});

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-4 md:grid-cols-3">
        <div>
          <label htmlFor="assign-org" className={labelStyles}>
            Organization
          </label>
          <select id="assign-org" name="organizationId" required defaultValue="" className={inputStyles}>
            <option value="" disabled>
              Choose…
            </option>
            {orgs.map((org) => (
              <option key={org.id} value={org.id}>
                {org.name}
              </option>
            ))}
          </select>
          <FieldError>{state.fieldErrors?.organizationId}</FieldError>
        </div>

        <div>
          <label htmlFor="assign-user" className={labelStyles}>
            User
          </label>
          <select id="assign-user" name="userId" required defaultValue="" className={inputStyles}>
            <option value="" disabled>
              Choose…
            </option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.label}
              </option>
            ))}
          </select>
          <FieldError>{state.fieldErrors?.userId}</FieldError>
        </div>

        <div>
          <label htmlFor="assign-role" className={labelStyles}>
            Role
          </label>
          <select id="assign-role" name="role" defaultValue="ORG_ADMIN" className={inputStyles}>
            {ORG_ROLES.map((role) => (
              <option key={role} value={role}>
                {ROLE_TEXT[role]}
              </option>
            ))}
          </select>
          <FieldError>{state.fieldErrors?.role}</FieldError>
        </div>
      </div>

      <FormNotice tone="error">{state.error}</FormNotice>
      <FormNotice tone="success">{state.ok ? state.message : undefined}</FormNotice>

      <SubmitButton pendingLabel="Saving…">Assign</SubmitButton>
    </form>
  );
}

export function MemberControls({
  organizationId,
  userId,
  role,
  label,
}: {
  organizationId: string;
  userId: string;
  role: OrgRole;
  label: string;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(action: () => Promise<ActionState>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (result.error) setError(result.error);
    });
  }

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <select
        aria-label={`Role for ${label}`}
        value={role}
        disabled={pending}
        onChange={(event) => run(() => setMemberRole(organizationId, userId, event.target.value as OrgRole))}
        className="h-8 rounded-full border border-white/10 bg-white/[0.06] px-3 text-sm text-white disabled:opacity-60"
      >
        {ORG_ROLES.map((value) => (
          <option key={value} value={value}>
            {ROLE_TEXT[value]}
          </option>
        ))}
      </select>
      <Button
        variant="ghost"
        size="sm"
        disabled={pending}
        aria-label={`Remove ${label}`}
        onClick={() => run(() => removeMember(organizationId, userId))}
      >
        Remove
      </Button>
      {error && (
        <span role="alert" className="w-full text-right text-sm text-destructive">
          {error}
        </span>
      )}
    </div>
  );
}
