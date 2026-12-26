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
  // True while the answers in use are newer than the ones stored.
  saveFailed: boolean;
  setDraftLanguage: (language: BundleLanguage) => void;
  // Stores the first answers, which count only once stored.
  save: (first: AppSettings) => Promise<void>;
  // Applies answers picked later at once and stores them behind the screen.
  change: (picked: Partial<AppSettings>) => void;
  retrySave: () => Promise<void>;
  retry: () => void;
  // Deletes the stored answers. The app then shows the first-launch questions.
  clear: () => Promise<void>;
}

export const SettingsContext = createContext<SettingsContextValue | null>(null);
