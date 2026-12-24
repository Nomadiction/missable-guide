import { prefersReducedMotion } from '../../../libs/kit/prefersReducedMotion';

// The map stands at the top of its screen, so scrolling there takes the lists off it.
export function showMapPane(): void {
  window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}
