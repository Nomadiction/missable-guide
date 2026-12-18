import { createContext } from 'react';

import type { RecordStatus } from '../storage/recordStatus';
import type { AppSettings } from './settingsTypes';

export interface SettingsContextValue {
  status: RecordStatus;
  // null until the player answered the first-launch questions.
  settings: AppSettings | null;
  save: (settings: AppSettings) => Promise<void>;
  retry: () => void;
  // Deletes the stored answers. The app then shows the first-launch questions.
  clear: () => Promise<void>;
}

export const SettingsContext = createContext<SettingsContextValue | null>(null);
