import { prefersReducedMotion } from '../../../libs/kit/prefersReducedMotion';

// Raises the sheet over the map and hands its lists the focus, since the button pressed may be gone from sight.
export function showMapLists(lists: HTMLElement | null): void {
  lists
    ?.closest('.map-sheet')
    ?.scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  lists?.focus({ preventScroll: true });
}
