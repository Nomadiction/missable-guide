import { use } from 'react';

import { UndoContext, type UndoContextValue } from './UndoContext';

export function useUndo(): UndoContextValue {
  const value = use(UndoContext);
  if (!value) {
    throw new Error('useUndo needs an UndoProvider above it.');
  }
  return value;
}
