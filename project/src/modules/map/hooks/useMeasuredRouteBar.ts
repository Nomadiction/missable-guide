import { type RefObject, useLayoutEffect } from 'react';

// Room over the bar for a control of one line (--target-control) under the handle of the panel (--space-screen). In
// rem, so it grows with the text.
const MIN_ROOM_REM = 4;

function readRemPx(): number {
  return Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
}

// How much of the card panel the bar at its foot covers. The font and the text size decide how its words wrap, so the
// height is measured, and a control reached by the keyboard stops above the bar. A panel the bar would fill lets it
// scroll away with the card.
export function useMeasuredRouteBar(barRef: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const bar = barRef.current;
    const panel = bar?.parentElement;
    if (!bar || !panel) {
      return undefined;
    }
    const measure = () => {
      const roomPx = panel.clientHeight - bar.offsetHeight;
      bar.toggleAttribute('data-pinned', roomPx >= MIN_ROOM_REM * readRemPx());
      panel.style.setProperty('--map-route-bar-height', `${bar.offsetHeight}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(bar, { box: 'border-box' });
    observer.observe(panel);
    return () => observer.disconnect();
  }, [barRef]);
}
