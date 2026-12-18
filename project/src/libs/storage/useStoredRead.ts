import { useCallback, useEffect, useEffectEvent, useState } from 'react';

import type { KeyValueStorage } from './keyValueStorage';
import type { RecordStatus } from './recordStatus';

export interface StoredRead<T> {
  status: RecordStatus;
  value: T;
  setValue: (next: T) => void;
  // Reads the record again, showing the loading state until it arrives.
  retry: () => void;
  // Reads the record again while the current value stays on screen.
  reload: () => void;
}

// One record read from storage, again on every retry. onRead runs with the value of each read not dropped by a later
// read or an unmount, before it is shown.
export function useStoredRead<T>(
  storage: KeyValueStorage,
  read: (storage: KeyValueStorage) => Promise<T>,
  empty: T,
  onRead: (stored: T) => void = ignoreRead,
): StoredRead<T> {
  const [value, setValue] = useState<T>(empty);
  const [status, setStatus] = useState<RecordStatus>('loading');
  const [attempt, setAttempt] = useState(0);
  const handleRead = useEffectEvent(onRead);
  const retry = useCallback(() => {
    setStatus('loading');
    setAttempt((previous) => previous + 1);
  }, []);
  const reload = useCallback(() => setAttempt((previous) => previous + 1), []);

  useEffect(() => {
    let active = true;
    read(storage).then(
      (stored) => {
        if (active) {
          handleRead(stored);
          setValue(stored);
          setStatus('ready');
        }
      },
      () => {
        if (active) {
          setStatus('failed');
        }
      },
    );
    return () => {
      active = false;
    };
  }, [storage, read, attempt]);

  return { status, value, setValue, retry, reload };
}

function ignoreRead(): void {}
