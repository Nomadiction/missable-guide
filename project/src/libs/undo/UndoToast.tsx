import { useEffect, useRef, useState } from 'react';

import { useStrings } from '../i18n/useStrings';
import { Toast } from '../kit/Toast';
import { tapFeedback } from '../telegram/tapFeedback';
import type { UndoOffer } from './UndoContext';
import { useUndo } from './useUndo';

// Long enough to read two words and reach the button with a thumb.
const SHOWN_MS = 6000;

// Offers to take back the last mark for a few seconds. A stray tap in a pocket or on the way past a list is the usual
// reason, so the way back is on the same screen.
export function UndoToast() {
  const { offer, dismissUndo } = useUndo();
  // The region stays in the page empty, since a screen reader reads out only what appears inside a known one.
  return (
    <div className="kit-toast-region" role="status">
      {offer && <OfferToast offer={offer} onClose={dismissUndo} />}
    </div>
  );
}

function OfferToast({ offer, onClose }: { offer: UndoOffer; onClose: () => void }) {
  const strings = useStrings();
  const [isHeld, setIsHeld] = useState(false);
  // The control the change was made with takes the focus back once the button under it is gone.
  const pressedRef = useRef<Element | null>(null);
  useEffect(() => {
    pressedRef.current = document.activeElement;
  }, [offer]);
  useEffect(() => {
    if (isHeld) {
      return undefined;
    }
    const timer = window.setTimeout(onClose, SHOWN_MS);
    return () => window.clearTimeout(timer);
    // A new change of the same kind starts the count again.
  }, [offer, isHeld, onClose]);
  const takeBack = () => {
    tapFeedback();
    offer.undo();
    onClose();
    if (pressedRef.current instanceof HTMLElement) {
      pressedRef.current.focus({ preventScroll: true });
    }
  };
  return <Toast text={offer.text} actionLabel={strings.undo} onAction={takeBack} onHold={setIsHeld} />;
}
