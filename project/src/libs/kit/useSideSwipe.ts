import { useEffect, useEffectEvent } from 'react';

// Shorter is a slip of the finger, and slower is a finger that rests while its owner reads.
const MIN_DISTANCE_PX = 56;
const MAX_DURATION_MS = 600;
// How much further sideways than down the finger has to go, or the player is scrolling the screen.
const MIN_SLOPE = 2;
// The edges of the screen belong to the phone's own way back.
const EDGE_PX = 24;

interface SwipeStart {
  x: number;
  y: number;
  time: number;
}

// Tells of a quick sideways move of one finger anywhere on the screen: to 'next' when it goes left, as a page is
// turned. A row that scrolls sideways itself keeps its own moves.
export function useSideSwipe(isOn: boolean, onSwipe: (to: 'next' | 'previous') => void): void {
  const swipe = useEffectEvent(onSwipe);
  useEffect(() => {
    if (!isOn) {
      return undefined;
    }
    let start: SwipeStart | null = null;
    const startSwipe = ({ touches, target, timeStamp }: TouchEvent) => {
      const [touch] = touches;
      const isAtEdge = touch && (touch.clientX < EDGE_PX || touch.clientX > window.innerWidth - EDGE_PX);
      start =
        touch && touches.length === 1 && !isAtEdge && !isInSidewaysRow(target)
          ? { x: touch.clientX, y: touch.clientY, time: timeStamp }
          : null;
    };
    const endSwipe = ({ changedTouches, timeStamp }: TouchEvent) => {
      const [touch] = changedTouches;
      if (!start || !touch) {
        return;
      }
      const across = touch.clientX - start.x;
      const down = touch.clientY - start.y;
      const isQuick = timeStamp - start.time <= MAX_DURATION_MS;
      start = null;
      if (isQuick && Math.abs(across) >= MIN_DISTANCE_PX && Math.abs(across) >= MIN_SLOPE * Math.abs(down)) {
        swipe(across < 0 ? 'next' : 'previous');
      }
    };
    document.addEventListener('touchstart', startSwipe, { passive: true });
    document.addEventListener('touchend', endSwipe, { passive: true });
    return () => {
      document.removeEventListener('touchstart', startSwipe);
      document.removeEventListener('touchend', endSwipe);
    };
  }, [isOn]);
}

function isInSidewaysRow(target: EventTarget | null): boolean {
  let element = target instanceof Element ? target : null;
  while (element) {
    if (element.scrollWidth > element.clientWidth && /auto|scroll/.test(getComputedStyle(element).overflowX)) {
      return true;
    }
    element = element.parentElement;
  }
  return false;
}
