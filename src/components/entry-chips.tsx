import { Chip } from '@/components/ui';
import type { EntryView } from '@/lib/types';

/** Scope and module tags. Cyan and amber match the dots on the calendar. */
export function EntryChips({ entry }: { entry: EntryView }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {entry.scope === 'PERSONAL' ? (
        <Chip tone="cyan">Personal</Chip>
      ) : (
        <>
          <Chip tone="amber">Official</Chip>
          {entry.moduleName && <Chip tone="outline">{entry.moduleName}</Chip>}
        </>
      )}
    </div>
  );
}
