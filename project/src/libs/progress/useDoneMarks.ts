import { useCallback, useMemo } from 'react';

import type { KeyValueStorage } from '../storage/keyValueStorage';
import { useStoredRecord, type RecordRules, type StoredRecord } from '../storage/useStoredRecord';

export interface DoneMarksRecord {
  record: StoredRecord<string[]>;
  ids: ReadonlySet<string>;
  mark: (id: string, done: boolean) => void;
}

// One stored list of ids the player has ticked off, such as missions done.
export function useDoneMarks(storage: KeyValueStorage, rules: RecordRules<string[]>): DoneMarksRecord {
  const record = useStoredRecord(storage, rules);
  const ids = useMemo(() => new Set(record.value), [record.value]);
  const mark = useCallback(
    (id: string, done: boolean) => {
      // A write after a failed read would erase the marks that could not be read.
      if (record.status !== 'ready') {
        return;
      }
      const rest = record.latest.current.filter((doneId) => doneId !== id);
      void record.store(done ? [...rest, id] : rest);
    },
    [record],
  );
  return useMemo(() => ({ record, ids, mark }), [record, ids, mark]);
}
