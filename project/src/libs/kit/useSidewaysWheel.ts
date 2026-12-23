import { type RefObject, useEffect } from 'react';

// Lets a mouse wheel move a row that runs past its edge: a mouse has no sideways swipe, and such a row hides its bar.
// At either end the wheel goes back to the page.
export function useSidewaysWheel(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const row = ref.current;
    if (!row) {
      return undefined;
    }
    const scrollRow = (event: WheelEvent) => {
      const before = row.scrollLeft;
      row.scrollLeft += event.deltaY;
      if (row.scrollLeft !== before) {
        event.preventDefault();
      }
    };
    // React listens to the wheel passively, and a passive listener cannot hold the page still.
    row.addEventListener('wheel', scrollRow, { passive: false });
    return () => row.removeEventListener('wheel', scrollRow);
  }, [ref]);
}
