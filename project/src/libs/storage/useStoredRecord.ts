import { useCallback, useMemo, useRef, useState, type RefObject } from 'react';

import type { KeyValueStorage } from './keyValueStorage';
import type { RecordStatus } from './recordStatus';
import { StaleCopyError } from './StaleCopyError';
import { useStoredRead } from './useStoredRead';

export interface StoredRecord<T> {
  status: RecordStatus;
  value: T;
  // True while the value on screen is newer than the last write that reached the storage.
  saveFailed: boolean;
  // True once another device changed the record and the last change here was dropped, until a change here is stored.
  changedElsewhere: boolean;
  // The newest value, for a callback made before the last render.
  latest: RefObject<T>;
  store: (next: T) => Promise<void>;
  // Writes the newest value again after a failed save.
  resave: () => void;
  retry: () => void;
  dismissChangedElsewhere: () => void;
}

// One value under one storage key: read once, then written one change at a time. CloudStorage requests can arrive
// out of order, so an older record that landed last would overwrite newer marks.
export function useStoredRecord<T>(
  storage: KeyValueStorage,
  read: (storage: KeyValueStorage) => Promise<T>,
  write: (storage: KeyValueStorage, value: T) => Promise<void>,
  empty: T,
): StoredRecord<T> {
  const [saveFailed, setSaveFailed] = useState(false);
  const [changedElsewhere, setChangedElsewhere] = useState(false);
  const latest = useRef<T>(empty);
  // True from a change found on another device until its value is read. A record of several parts is read part by part,
  // so a save in between would put the old list over the fresh one.
  const isOutdatedRef = useRef(false);
  const { status, value, setValue, retry, reload } = useStoredRead(storage, read, empty, (stored) => {
    latest.current = stored;
    isOutdatedRef.current = false;
    // What is on screen now is what the storage holds, even after a save that failed.
    setSaveFailed(false);
  });
  const queueRef = useRef<Promise<void>>(Promise.resolve());
  const versionRef = useRef(0);

  const store = useCallback(
    (next: T): Promise<void> => {
      latest.current = next;
      setValue(next);
      versionRef.current += 1;
      const version = versionRef.current;
      const queued = queueRef.current.then(async () => {
        if (isOutdatedRef.current) {
          throw new StaleCopyError('the record');
        }
        // A later change is queued behind this one and stores this value too.
        if (version === versionRef.current) {
          await write(storage, latest.current);
        }
      });
      queueRef.current = queued.catch(() => undefined);
      queued.then(
        () => {
          if (version === versionRef.current) {
            setSaveFailed(false);
            setChangedElsewhere(false);
          }
        },
        (error: unknown) => {
          // Another device changed the record after an offline read. The fresh one replaces it on screen in place, so
          // the control just pressed keeps its focus.
          if (error instanceof StaleCopyError) {
            isOutdatedRef.current = true;
            setChangedElsewhere(true);
            reload();
            return;
          }
          setSaveFailed(true);
        },
      );
      return queued;
    },
    [storage, write, setValue, reload],
  );

  const resave = useCallback(() => void store(latest.current).catch(() => undefined), [store]);
  const dismissChangedElsewhere = useCallback(() => setChangedElsewhere(false), []);

  return useMemo(
    () => ({ status, value, saveFailed, changedElsewhere, latest, store, resave, retry, dismissChangedElsewhere }),
    [status, value, saveFailed, changedElsewhere, store, resave, retry, dismissChangedElsewhere],
  );
}
