import type { AppSettings } from './settingsTypes';
import { useSettings } from './useSettings';

// For screens behind the first-launch gate, which never render before the player answered.
export function useChosenSettings(): AppSettings {
  const { settings } = useSettings();
  if (!settings) {
    throw new Error('useChosenSettings is used on a screen the first-launch gate should have held back.');
  }
  return settings;
}
