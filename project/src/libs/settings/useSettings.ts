import { use } from 'react';

import { SettingsContext, type SettingsContextValue } from './SettingsContext';

export function useSettings(): SettingsContextValue {
  const context = use(SettingsContext);
  if (!context) {
    throw new Error('useSettings needs a SettingsProvider above it.');
  }
  return context;
}
