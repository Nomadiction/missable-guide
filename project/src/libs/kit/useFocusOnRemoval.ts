import { type RefObject, useEffect, useRef } from 'react';

// A removed row takes the focused button with it, so the target takes focus and a screen reader stays on the screen.
// The count is null until the list is final, so a list that shrinks while the screen loads takes no focus.
export function useFocusOnRemoval(
  shownCount: number | null,
  targetRef: RefObject<HTMLElement | null>,
  options?: FocusOptions,
): void {
  const previousCount = useRef(shownCount);
  const preventScroll = options?.preventScroll ?? false;
  useEffect(() => {
    const isRemoved = shownCount !== null && previousCount.current !== null && shownCount < previousCount.current;
    const isFocusLost = document.activeElement === null || document.activeElement === document.body;
    if (isRemoved && isFocusLost) {
      targetRef.current?.focus({ preventScroll });
    }
    previousCount.current = shownCount;
  }, [shownCount, targetRef, preventScroll]);
}
