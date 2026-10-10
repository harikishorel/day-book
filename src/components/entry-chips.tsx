import { Chip } from '@/components/ui';
import type { EntryView } from '@/lib/types';

/** Scope and module tags: "Personal", or "Official" plus the module name. */
export function EntryChips({ entry }: { entry: EntryView }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {entry.scope === 'PERSONAL' ? (
        <Chip>Personal</Chip>
      ) : (
        <>
          <Chip tone="primary">Official</Chip>
          {entry.moduleName && <Chip tone="outline">{entry.moduleName}</Chip>}
        </>
      )}
    </div>
  );
}
