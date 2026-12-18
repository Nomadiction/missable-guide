import { use } from 'react';

import { ProgressContext, type ProgressContextValue } from './ProgressContext';

export function useProgress(): ProgressContextValue {
  const context = use(ProgressContext);
  if (!context) {
    throw new Error('useProgress needs a ProgressProvider above it.');
  }
  return context;
}
