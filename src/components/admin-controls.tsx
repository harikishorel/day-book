'use client';

import { useActionState, useEffect, useRef, useState, useTransition } from 'react';
import {
  assignMember,
  createOrganization,
  removeMember,
  setMemberRole,
} from '@/app/(protected)/admin/super/actions';
import { Modal } from '@/components/modal';
import { Select } from '@/components/select';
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
        <Select
          id="org-admin"
          name="adminUserId"
          defaultValue=""
          block
          options={[{ value: '', label: 'Assign later' }, ...users.map((user) => ({ value: user.id, label: user.label }))]}
        />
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
          <Select
            id="assign-org"
            name="organizationId"
            placeholder="Choose…"
            block
            options={orgs.map((org) => ({ value: org.id, label: org.name }))}
          />
          <FieldError>{state.fieldErrors?.organizationId}</FieldError>
        </div>

        <div>
          <label htmlFor="assign-user" className={labelStyles}>
            User
          </label>
          <Select
            id="assign-user"
            name="userId"
            placeholder="Choose…"
            block
            options={users.map((user) => ({ value: user.id, label: user.label }))}
          />
          <FieldError>{state.fieldErrors?.userId}</FieldError>
        </div>

        <div>
          <label htmlFor="assign-role" className={labelStyles}>
            Role
          </label>
          <Select
            id="assign-role"
            name="role"
            defaultValue="ORG_ADMIN"
            block
            options={ORG_ROLES.map((role) => ({ value: role, label: ROLE_TEXT[role] }))}
          />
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
      <Select
        aria-label={`Role for ${label}`}
        size="xs"
        align="end"
        menuMinWidth={140}
        value={role}
        disabled={pending}
        onChange={(next) => run(() => setMemberRole(organizationId, userId, next as OrgRole))}
        options={ORG_ROLES.map((value) => ({ value, label: ROLE_TEXT[value] }))}
      />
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
