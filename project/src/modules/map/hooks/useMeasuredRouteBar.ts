import { type RefObject, useLayoutEffect } from 'react';

// How much of the card panel the bar at its foot covers. The font and the text size decide how its words wrap, so the
// height is measured, and a control reached by the keyboard stops above the bar.
export function useMeasuredRouteBar(barRef: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const bar = barRef.current;
    const panel = bar?.parentElement;
    if (!bar || !panel) {
      return undefined;
    }
    const measure = () => panel.style.setProperty('--map-route-bar-height', `${bar.offsetHeight}px`);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(bar, { box: 'border-box' });
    return () => observer.disconnect();
  }, [barRef]);
}
