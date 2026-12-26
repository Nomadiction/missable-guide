import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';

import { buildOrderFreeText } from './buildOrderFreeText';
import type { KeyValueStorage } from './keyValueStorage';
import { NotSentError } from './NotSentError';
import type { RecordStatus } from './recordStatus';
import { StaleCopyError } from './StaleCopyError';
import { useStoredRead } from './useStoredRead';

// What the record holds and how it is kept. Made once, since a new one on every render would read the storage again.
export interface RecordRules<T> {
  read: (storage: KeyValueStorage) => Promise<T>;
  write: (storage: KeyValueStorage, value: T) => Promise<void>;
  // The value of two devices that both changed it since `base`.
  join: (base: T, own: T, other: T) => T;
  empty: T;
}

export interface StoredRecord<T> {
  status: RecordStatus;
  value: T;
  // True while the value on screen is newer than the last write that reached the storage.
  saveFailed: boolean;
  // The newest value, for a callback made before the last render.
  latest: RefObject<T>;
  store: (next: T) => Promise<void>;
  // Keeps the old value in use until the new one is stored, for a change that must not count before that.
  storeBeforeShowing: (next: T) => Promise<void>;
  // Stores the empty value whatever another device has marked meanwhile.
  clear: () => Promise<void>;
  // Writes the newest value again after a failed save. Settles once the storage has answered, whatever the answer.
  resave: () => Promise<void>;
  retry: () => void;
}

// Another device would have to write between every read and write of this one to use them all up.
const MAX_WRITES = 3;

// One value under one storage key: read once, then written one change at a time, since CloudStorage requests can arrive
// out of order and an older record that landed last would overwrite newer marks. What another device stored meanwhile
// is joined with the changes made here, both before a save and when the player comes back to the app.
export function useStoredRecord<T>(storage: KeyValueStorage, rules: RecordRules<T>): StoredRecord<T> {
  const { read, write, join, empty } = rules;
  const [saveFailed, setSaveFailed] = useState(false);
  const latest = useRef<T>(empty);
  // What the storage is known to hold, so the changes made here can be told from those of another device.
  const base = useRef<T>(empty);
  const { status, value, setValue, retry } = useStoredRead(storage, read, empty, (stored) => {
    latest.current = stored;
    base.current = stored;
  });
  const queueRef = useRef<Promise<void>>(Promise.resolve());
  const versionRef = useRef(0);
  // True from a clearing until it is stored: marks another device added since are cleared too.
  const isClearingRef = useRef(false);

  // True from the call of storeBeforeShowing until its value is stored or has failed.
  const isReplacingRef = useRef(false);

  // True from the start of a catch-up until it is done. One that failed halfway through a record of several parts
  // leaves the storage thinking the app knows the new ones, so nothing is written before another catch-up.
  const isBehindRef = useRef(false);

  // Values sent without an answer, as text. Any of them may have reached the storage or may still reach it, and then
  // it must not pass for the work of another device.
  const unansweredRef = useRef<string[]>([]);

  // Reads what another device may have stored and puts the changes made here on top of it.
  const catchUp = useCallback(async () => {
    isBehindRef.current = true;
    const stored = await read(storage);
    isBehindRef.current = false;
    const storedText = buildOrderFreeText(stored);
    const common = unansweredRef.current.includes(storedText) ? stored : base.current;
    unansweredRef.current = unansweredRef.current.filter((text) => text !== storedText);
    latest.current = isClearingRef.current ? latest.current : join(common, latest.current, stored);
    base.current = stored;
    setValue(latest.current);
  }, [storage, read, join, setValue]);

  const save = useCallback(async () => {
    if (isBehindRef.current) {
      await catchUp();
    }
    for (let writes = 1; ; writes += 1) {
      const sent = latest.current;
      try {
        await write(storage, sent);
        base.current = sent;
        isClearingRef.current = false;
        return;
      } catch (error) {
        if (!(error instanceof StaleCopyError)) {
          if (!(error instanceof NotSentError)) {
            unansweredRef.current.push(buildOrderFreeText(sent));
          }
          throw error;
        }
        if (writes === MAX_WRITES) {
          throw error;
        }
        await catchUp();
      }
    }
  }, [storage, write, catchUp]);

  const store = useCallback(
    (next: T): Promise<void> => {
      if (isReplacingRef.current) {
        // Stored after the replacement, a change of the old value would bring that value back.
        return Promise.resolve();
      }
      latest.current = next;
      setValue(next);
      versionRef.current += 1;
      const version = versionRef.current;
      const queued = queueRef.current.then(async () => {
        // A later change is queued behind this one and stores this value too.
        if (version === versionRef.current) {
          await save();
        }
      });
      queueRef.current = queued.catch(() => undefined);
      queued.then(
        () => {
          if (version === versionRef.current) {
            setSaveFailed(false);
          }
        },
        () => setSaveFailed(true),
      );
      return queued;
    },
    [save, setValue],
  );

  // The new value replaces the whole record, so nothing is joined with it, and until it is stored nothing the app works
  // with is touched. One that got no answer may land later, and the next catch-up then takes it as it is.
  const storeBeforeShowing = useCallback(
    (next: T): Promise<void> => {
      isReplacingRef.current = true;
      const queued = queueRef.current
        .then(async () => {
          for (let writes = 1; ; writes += 1) {
            try {
              await write(storage, next);
              break;
            } catch (error) {
              if (!(error instanceof StaleCopyError) || writes === MAX_WRITES) {
                throw error;
              }
              // The storage lets the write through once read afresh. If it fails, what was read is still to be joined.
              isBehindRef.current = true;
              await read(storage);
            }
          }
          isBehindRef.current = false;
          latest.current = next;
          base.current = next;
          setValue(next);
          setSaveFailed(false);
        })
        .finally(() => {
          isReplacingRef.current = false;
        });
      queueRef.current = queued.catch(() => undefined);
      return queued;
    },
    [storage, read, write, setValue],
  );

  const clear = useCallback(() => {
    isClearingRef.current = true;
    return store(empty);
  }, [store, empty]);

  const resave = useCallback(() => store(latest.current).catch(() => undefined), [store]);

  useEffect(() => {
    const catchUpOnReturn = () => {
      if (document.visibilityState === 'visible' && status === 'ready') {
        const caughtUp = queueRef.current.then(catchUp).then(() => {
          // Marks of this device the storage does not hold: their save failed, or an older one landed after it.
          if (buildOrderFreeText(latest.current) !== buildOrderFreeText(base.current)) {
            void resave();
          }
        });
        // Without an answer the marks on screen stay, and the next save checks them again.
        queueRef.current = caughtUp.catch(() => undefined);
      }
    };
    document.addEventListener('visibilitychange', catchUpOnReturn);
    return () => document.removeEventListener('visibilitychange', catchUpOnReturn);
  }, [status, catchUp, resave]);

  return useMemo(
    () => ({ status, value, saveFailed, latest, store, storeBeforeShowing, clear, resave, retry }),
    [status, value, saveFailed, store, storeBeforeShowing, clear, resave, retry],
  );
}
