import { type RefObject, useLayoutEffect } from 'react';

// How far down the controls reach over the map. A notice, a chosen collection and larger text all make them taller, so
// the height is measured, and the zoom buttons and the view of the map keep clear of whatever is there.
export function useMeasuredCover(stageRef: RefObject<HTMLElement | null>, controlsRef: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const stage = stageRef.current;
    const controls = controlsRef.current;
    if (!stage || !controls) {
      return undefined;
    }
    const measure = () => stage.style.setProperty('--map-cover-top', `${controls.offsetHeight}px`);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(controls);
    return () => observer.disconnect();
  }, [stageRef, controlsRef]);
}
