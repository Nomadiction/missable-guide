import { createContext } from 'react';

import type { BundleLanguage } from '../bundle/bundleTypes';
import type { RecordStatus } from '../storage/recordStatus';
import type { AppSettings } from './settingsTypes';

export interface SettingsContextValue {
  status: RecordStatus;
  // null until the player answered the first-launch questions.
  settings: AppSettings | null;
  // Language picked in the first-launch questions and not stored yet, so the questions themselves switch to it.
  draftLanguage: BundleLanguage | null;
  setDraftLanguage: (language: BundleLanguage) => void;
  save: (settings: AppSettings) => Promise<void>;
  retry: () => void;
  // Deletes the stored answers. The app then shows the first-launch questions.
  clear: () => Promise<void>;
}

export const SettingsContext = createContext<SettingsContextValue | null>(null);
