import { render, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { createMemoryStorage } from '../../test/memoryStorage';
import { StaleCopyError } from '../storage/StaleCopyError';
import { SETTINGS_KEY } from './constants/settingsKey';
import type { SettingsContextValue } from './SettingsContext';
import { SettingsProvider } from './SettingsProvider';
import { useSettings } from './useSettings';

describe('SettingsProvider', () => {
  it('saves the answers after a fresh read when another device changed them since an offline read', async () => {
    const stored = createMemoryStorage({});
    let staleUntilRead = true;
    // As the device copy does: the first save is refused, and a read of the key lets the next one through.
    const storage = {
      getItem: vi.fn(async (key: string) => {
        staleUntilRead = false;
        return stored.getItem(key);
      }),
      setItem: vi.fn(async (key: string, value: string) => {
        if (staleUntilRead) {
          throw new StaleCopyError(key);
        }
        await stored.setItem(key, value);
      }),
    };
    const seen: { current: SettingsContextValue | null } = { current: null };
    function Probe() {
      seen.current = useSettings();
      return null;
    }
    render(
      <SettingsProvider storage={storage}>
        <Probe />
      </SettingsProvider>,
    );
    await waitFor(() => expect(seen.current?.status).toBe('ready'));
    staleUntilRead = true;
    await seen.current?.save({ language: 'en', chapter: 2, spoilerMode: 'all' });
    expect(stored.values.get(SETTINGS_KEY)).toContain('"language":"en"');
    await waitFor(() => expect(seen.current?.settings?.language).toBe('en'));
  });
});
