import { useCallback, useMemo } from 'react';

import type { KeyValueStorage } from '../storage/keyValueStorage';
import { useStoredRecord, type StoredRecord } from '../storage/useStoredRecord';
import type { DoneMarkStore } from './createDoneMarkStore';

export interface DoneMarksRecord {
  record: StoredRecord<string[]>;
  ids: ReadonlySet<string>;
  mark: (id: string, done: boolean) => void;
}

export const NO_MARKS: string[] = [];

// One stored list of ids the player has ticked off, such as missions done.
export function useDoneMarks(storage: KeyValueStorage, { read, write }: DoneMarkStore): DoneMarksRecord {
  const record = useStoredRecord(storage, read, write, NO_MARKS);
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
