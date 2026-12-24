import { type RefObject, useEffect } from 'react';

// Distance the screen may scroll before its round buttons would run under Telegram's own.
const CLEAR_SCROLL_PX = 8;

// Full screen, Telegram lays its buttons and the phone its clock over the top of the app. The strip behind them stays
// clear while the frame or the title of a screen is there, and fills in as soon as its words would run under it.
// Marked on the elements themselves, since a render on every scroll would make the scroll stutter.
export function useTopStrip(layoutRef: RefObject<HTMLElement | null>, stripRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const updateStrip = () => {
      const layout = layoutRef.current;
      const strip = stripRef.current;
      if (!layout || !strip) {
        return;
      }
      const words = layout.querySelector('.kit-screen-hero-eyebrow, h1');
      const isReached = words ? words.getBoundingClientRect().top < strip.offsetHeight : window.scrollY > 0;
      strip.toggleAttribute('data-filled', isReached);
      layout.toggleAttribute('data-scrolled', strip.offsetHeight > 0 && window.scrollY > CLEAR_SCROLL_PX);
    };
    updateStrip();
    window.addEventListener('scroll', updateStrip, { passive: true });
    return () => window.removeEventListener('scroll', updateStrip);
  }, [layoutRef, stripRef]);
}
