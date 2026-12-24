import { type PointerEvent, type RefObject, useRef } from 'react';

// How far down the panel has to be dragged to let it go: less is a slip of the finger.
const DISMISS_DISTANCE_PX = 56;

// Lets a finger pull a panel at the foot of the screen down and away by its handle.
export function useDragToDismiss(panelRef: RefObject<HTMLElement | null>, onDismiss: () => void) {
  const startYRef = useRef<number | null>(null);
  const movePanel = (distance: number) => {
    panelRef.current?.style.setProperty('translate', distance > 0 ? `0 ${distance}px` : 'none');
  };
  const readDistance = (event: PointerEvent) =>
    startYRef.current === null ? 0 : Math.max(0, event.clientY - startYRef.current);
  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      startYRef.current = event.clientY;
      // The finger may slide off the handle, and the panel still has to follow it.
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove: (event: PointerEvent) => {
      if (startYRef.current !== null) {
        movePanel(readDistance(event));
      }
    },
    onPointerUp: (event: PointerEvent) => {
      const distance = readDistance(event);
      startYRef.current = null;
      if (distance >= DISMISS_DISTANCE_PX) {
        onDismiss();
      } else {
        movePanel(0);
      }
    },
    onPointerCancel: () => {
      startYRef.current = null;
      movePanel(0);
    },
  };
}
