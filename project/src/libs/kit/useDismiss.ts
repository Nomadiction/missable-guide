import { type RefObject, useEffect, useEffectEvent } from 'react';

// Closes an open panel on Escape and on a tap anywhere outside it, as a menu closes.
export function useDismiss(isOpen: boolean, panelRef: RefObject<HTMLElement | null>, onDismiss: () => void): void {
  const dismiss = useEffectEvent(onDismiss);
  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    const dismissOutside = ({ target }: PointerEvent) => {
      if (target instanceof Node && !panelRef.current?.contains(target)) {
        dismiss();
      }
    };
    const dismissOnEscape = ({ key }: KeyboardEvent) => {
      if (key === 'Escape') {
        dismiss();
      }
    };
    // In the capture phase, since the map stops the taps on it from bubbling up to the document.
    document.addEventListener('pointerdown', dismissOutside, true);
    document.addEventListener('keydown', dismissOnEscape);
    return () => {
      document.removeEventListener('pointerdown', dismissOutside, true);
      document.removeEventListener('keydown', dismissOnEscape);
    };
  }, [isOpen, panelRef]);
}
