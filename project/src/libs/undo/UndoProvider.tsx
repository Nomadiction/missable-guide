import { useCallback, useMemo, useState, type ReactNode } from 'react';

import { UndoContext, type UndoOffer } from './UndoContext';

// Keeps the last change that can be taken back, for the layout to show over any screen.
export function UndoProvider({ children }: { children: ReactNode }) {
  const [offer, setOffer] = useState<UndoOffer | null>(null);
  const dismissUndo = useCallback(() => setOffer(null), []);
  const value = useMemo(() => ({ offer, offerUndo: setOffer, dismissUndo }), [offer, dismissUndo]);
  return <UndoContext value={value}>{children}</UndoContext>;
}
