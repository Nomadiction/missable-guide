// For motion a script starts, which the motion tokens of the styles do not reach.
export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
