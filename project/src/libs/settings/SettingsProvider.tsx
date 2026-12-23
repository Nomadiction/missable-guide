import { useCallback, useMemo, useState, type ReactNode } from 'react';

import type { BundleLanguage } from '../bundle/bundleTypes';
import type { KeyValueStorage } from '../storage/keyValueStorage';
import { SettingsContext } from './SettingsContext';
import { StaleCopyError } from '../storage/StaleCopyError';
import { useStoredRead } from '../storage/useStoredRead';
import { clearSettings, readSettings, writeSettings } from './settingsStore';
import type { AppSettings } from './settingsTypes';

interface SettingsProviderProps {
  storage: KeyValueStorage;
  children: ReactNode;
}

// No answers stored yet: the app shows the first-launch questions.
const NO_SETTINGS: AppSettings | null = null;

export function SettingsProvider({ storage, children }: SettingsProviderProps) {
  const { status, value: settings, setValue: setSettings, retry } = useStoredRead(storage, readSettings, NO_SETTINGS);
  const [draftLanguage, setDraftLanguage] = useState<BundleLanguage | null>(null);

  // Shown only once stored, unlike the marks: unsaved first-launch answers must keep the questions on screen.
  const save = useCallback(
    async (next: AppSettings) => {
      await writeSettings(storage, next).catch(async (error: unknown) => {
        if (!(error instanceof StaleCopyError)) {
          throw error;
        }
        // The answers are a whole new choice made on this screen, so it wins over another device once read afresh.
        await readSettings(storage);
        await writeSettings(storage, next);
      });
      setSettings(next);
      setDraftLanguage(null);
    },
    [storage, setSettings],
  );

  const clear = useCallback(async () => {
    await clearSettings(storage);
    setSettings(NO_SETTINGS);
  }, [storage, setSettings]);

  const value = useMemo(
    () => ({ status, settings, draftLanguage, setDraftLanguage, save, retry, clear }),
    [status, settings, draftLanguage, save, retry, clear],
  );
  return <SettingsContext value={value}>{children}</SettingsContext>;
}
