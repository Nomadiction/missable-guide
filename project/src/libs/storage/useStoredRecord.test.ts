import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { createMemoryStorage } from '../../test/memoryStorage';
import type { KeyValueStorage } from './keyValueStorage';
import { StaleCopyError } from './StaleCopyError';
import { useStoredRecord } from './useStoredRecord';

const KEY = 'marks';
const EMPTY = '';

const read = async (storage: KeyValueStorage) => (await storage.getItem(KEY)) ?? EMPTY;
const write = (storage: KeyValueStorage, value: string) => storage.setItem(KEY, value);

describe('useStoredRecord', () => {
  it('saves nothing between a change found on another device and the read of its value', async () => {
    const cloud = createMemoryStorage({ [KEY]: 'old' });
    let isStale = true;
    let answerRead = () => {};
    let gate = Promise.resolve();
    const storage: KeyValueStorage = {
      getItem: (key) => gate.then(() => cloud.getItem(key)),
      setItem: (key, value) => {
        if (isStale) {
          isStale = false;
          cloud.values.set(KEY, 'from the other device');
          gate = new Promise((resolve) => {
            answerRead = resolve;
          });
          return Promise.reject(new StaleCopyError(key));
        }
        return cloud.setItem(key, value);
      },
    };
    const { result } = renderHook(() => useStoredRecord(storage, read, write, EMPTY));
    await waitFor(() => expect(result.current.status).toBe('ready'));

    await act(() => result.current.store('old, first').catch(() => undefined));
    await act(() => result.current.store('old, second').catch(() => undefined));
    expect(cloud.values.get(KEY)).toBe('from the other device');

    await act(async () => answerRead());
    await waitFor(() => expect(result.current.value).toBe('from the other device'));
    expect(result.current.changedElsewhere).toBe(true);

    await act(() => result.current.store('from the other device, third'));
    expect(cloud.values.get(KEY)).toBe('from the other device, third');
    expect(result.current.changedElsewhere).toBe(false);
  });
});
