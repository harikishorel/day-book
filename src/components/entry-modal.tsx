'use client';

import { useRouter } from 'next/navigation';
import { useActionState, useEffect, useRef, useState, useTransition } from 'react';
import { deleteEntry, updateEntry } from '@/app/(protected)/journal/actions';
import { EntryChips } from '@/components/entry-chips';
import { Markdown } from '@/components/markdown';
import { Modal } from '@/components/modal';
import { SubmitButton } from '@/components/submit-button';
import { Button, FieldError, FormNotice, inputStyles, labelStyles, textareaStyles } from '@/components/ui';
import type { ActionState } from '@/lib/action-state';
import type { EntryView } from '@/lib/types';
import { formatLongDate } from '@/lib/utils';

export function EntryModal({
  entry,
  startInEditMode,
  knownModules,
  onClose,
  onMutated,
}: {
  entry: EntryView;
  startInEditMode: boolean;
  knownModules: string[];
  onClose: () => void;
  /** Called after a successful save or delete, so a client-side cache can refresh. */
  onMutated?: () => void;
}) {
  return (
    <Modal title={formatLongDate(entry.entryDate)} size="lg" onClose={onClose}>
      {(close) => (
        <EntryModalBody
          entry={entry}
          startInEditMode={startInEditMode && entry.isMine}
          knownModules={knownModules}
          close={close}
          onMutated={onMutated}
        />
      )}
    </Modal>
  );
}

function EntryModalBody({
  entry,
  startInEditMode,
  knownModules,
  close,
  onMutated,
}: {
  entry: EntryView;
  startInEditMode: boolean;
  knownModules: string[];
  close: () => void;
  onMutated?: () => void;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(startInEditMode);
  const [content, setContent] = useState(entry.content);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, startDelete] = useTransition();
  const [state, formAction] = useActionState<ActionState, FormData>(updateEntry, {});
  const closedAfterSave = useRef(false);

  useEffect(() => {
    if (state.ok && !closedAfterSave.current) {
      closedAfterSave.current = true;
      onMutated?.();
      router.refresh();
      close();
    }
  }, [state.ok, router, close, onMutated]);

  function confirmDelete() {
    setDeleteError(null);
    startDelete(async () => {
      const result = await deleteEntry(entry.id);
      if (result.error) {
        setDeleteError(result.error);
        return;
      }
      onMutated?.();
      router.refresh();
      close();
    });
  }

  if (!editing) {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <EntryChips entry={entry} />
          {!entry.isMine && <span className="text-sm text-muted-foreground">Written by {entry.authorName}</span>}
        </div>

        <Markdown>{entry.content}</Markdown>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <Button variant="outline" onClick={close}>
            Close
          </Button>
          {entry.isMine && (
            <div className="flex items-center gap-2">
              {confirmingDelete ? (
                <>
                  <span className="text-sm text-muted-foreground">Delete this entry for good?</span>
                  <Button variant="ghost" size="sm" onClick={() => setConfirmingDelete(false)} disabled={deleting}>
                    Keep it
                  </Button>
                  <Button variant="danger" size="sm" onClick={confirmDelete} disabled={deleting}>
                    {deleting ? 'Deleting…' : 'Delete entry'}
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="ghost" onClick={() => setConfirmingDelete(true)}>
                    Delete
                  </Button>
                  <Button onClick={() => setEditing(true)}>Edit</Button>
                </>
              )}
            </div>
          )}
        </div>
        <FormNotice tone="error">{deleteError ?? undefined}</FormNotice>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="id" value={entry.id} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="edit-date" className={labelStyles}>
            Date
          </label>
          <input
            id="edit-date"
            name="entryDate"
            type="date"
            required
            defaultValue={entry.entryDate}
            className={inputStyles}
          />
          <FieldError>{state.fieldErrors?.entryDate}</FieldError>
        </div>

        {entry.scope === 'OFFICIAL' && (
          <div>
            <label htmlFor="edit-module" className={labelStyles}>
              Module
            </label>
            <input
              id="edit-module"
              name="moduleName"
              list="edit-module-options"
              maxLength={100}
              defaultValue={entry.moduleName ?? ''}
              placeholder="Frontend, Backend, DevOps…"
              className={inputStyles}
            />
            <datalist id="edit-module-options">
              {knownModules.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
            <FieldError>{state.fieldErrors?.moduleName}</FieldError>
          </div>
        )}
      </div>

      <div>
        <label htmlFor="edit-content" className={labelStyles}>
          Entry (Markdown)
        </label>
        <textarea
          id="edit-content"
          name="content"
          required
          rows={12}
          value={content}
          onChange={(event) => setContent(event.target.value)}
          className={`${textareaStyles} font-serif text-base leading-relaxed`}
        />
        <FieldError>{state.fieldErrors?.content}</FieldError>
      </div>

      <FormNotice tone="error">{state.error}</FormNotice>

      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button variant="ghost" onClick={() => setEditing(false)}>
          Cancel
        </Button>
        <SubmitButton pendingLabel="Saving…">Save changes</SubmitButton>
      </div>
    </form>
  );
}
