import { createContext } from 'react';

export interface UndoOffer {
  // What just happened, such as "Marked as done".
  text: string;
  undo: () => void;
}

export interface UndoContextValue {
  // The change that can still be taken back. A later one takes its place.
  offer: UndoOffer | null;
  offerUndo: (offer: UndoOffer) => void;
  dismissUndo: () => void;
}

export const UndoContext = createContext<UndoContextValue | null>(null);
