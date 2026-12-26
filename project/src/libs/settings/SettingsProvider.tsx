import { useCallback, useMemo, useState, type ReactNode } from 'react';

import type { BundleLanguage } from '../bundle/bundleTypes';
import type { KeyValueStorage } from '../storage/keyValueStorage';
import { type RecordRules, useStoredRecord } from '../storage/useStoredRecord';
import { joinSettings } from './joinSettings';
import { SettingsContext } from './SettingsContext';
import { clearSettings, readSettings, writeSettings } from './settingsStore';
import type { AppSettings } from './settingsTypes';

interface SettingsProviderProps {
  storage: KeyValueStorage;
  children: ReactNode;
}

const SETTINGS: RecordRules<AppSettings | null> = {
  read: readSettings,
  write: (storage, settings) => (settings ? writeSettings(storage, settings) : clearSettings(storage)),
  join: joinSettings,
  // No answers stored yet: the app shows the first-launch questions.
  empty: null,
};

export function SettingsProvider({ storage, children }: SettingsProviderProps) {
  const record = useStoredRecord(storage, SETTINGS);
  const { status, value: settings, saveFailed, latest, store, storeBeforeShowing, resave, retry } = record;
  const [draftLanguage, setDraftLanguage] = useState<BundleLanguage | null>(null);

  // Unlike a pick, the first answers must keep the questions on screen until they are stored.
  const save = useCallback(
    async (first: AppSettings) => {
      await storeBeforeShowing(first);
      setDraftLanguage(null);
    },
    [storeBeforeShowing],
  );

  const change = useCallback(
    (picked: Partial<AppSettings>) => {
      if (latest.current) {
        void store({ ...latest.current, ...picked }).catch(() => undefined);
      }
    },
    [latest, store],
  );

  // The answers stay in use until they are deleted, or a failed reset would pass for a done one.
  const clear = useCallback(() => storeBeforeShowing(null), [storeBeforeShowing]);

  const value = useMemo(
    () => ({
      status,
      settings,
      draftLanguage,
      saveFailed,
      setDraftLanguage,
      save,
      change,
      retrySave: resave,
      retry,
      clear,
    }),
    [status, settings, draftLanguage, saveFailed, save, change, resave, retry, clear],
  );
  return <SettingsContext value={value}>{children}</SettingsContext>;
}
