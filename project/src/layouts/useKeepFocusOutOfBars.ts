import { useEffect, type RefObject } from 'react';

// The notices of a failed save stick to the top and come from inside the screen, so no ref reaches them.
const NOTICES_SELECTOR = '.app-layout-notices';

// WebKit counts an element behind a sticky bar as visible and skips scroll-padding, so focus would stay under the bars.
export function useKeepFocusOutOfBars(tabs: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const reveal = (event: FocusEvent) => {
      const target = event.target;
      // Only keyboard focus: scrolling under a tap would move the control away before the click lands.
      if (!(target instanceof HTMLElement) || !target.matches(':focus-visible')) {
        return;
      }
      // The app focuses a title itself when a screen opens, and the way back keeps the place the player left.
      if (target.tabIndex < 0) {
        return;
      }
      const notices = document.querySelector(NOTICES_SELECTOR);
      if ([tabs.current, notices].some((bar) => bar?.contains(target))) {
        return;
      }
      const box = target.getBoundingClientRect();
      const top = Math.max(0, notices?.getBoundingClientRect().bottom ?? 0);
      const bottom = tabs.current?.getBoundingClientRect().top ?? window.innerHeight;
      if (box.bottom > bottom) {
        window.scrollBy(0, box.bottom - bottom);
      } else if (box.top < top) {
        window.scrollBy(0, box.top - top);
      }
    };
    document.addEventListener('focusin', reveal);
    return () => document.removeEventListener('focusin', reveal);
  }, [tabs]);
}
