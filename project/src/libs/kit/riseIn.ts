// A new screen rises into place as it fades in. The animation runs on the box that stays, so the screen inside keeps
// its state; the timing comes from the motion tokens, which a player who asked for less motion has at zero.
export function riseIn(element: HTMLElement | null): void {
  // jsdom and old engines have no Web Animations: the screen then simply appears.
  if (!element || typeof element.animate !== 'function') {
    return;
  }
  const style = getComputedStyle(element);
  const duration = readMilliseconds(style.getPropertyValue('--motion-screen'));
  if (!(duration > 0)) {
    return;
  }
  const rise = style.getPropertyValue('--motion-rise').trim();
  element.animate(
    [
      { opacity: 0, transform: `translateY(${rise})` },
      { opacity: 1, transform: 'none' },
    ],
    { duration, easing: style.getPropertyValue('--motion-ease').trim() || 'ease-out' },
  );
}

// The build minifies "180ms" to ".18s", so a token may come in either unit.
function readMilliseconds(token: string): number {
  const value = Number.parseFloat(token);
  return token.trim().endsWith('ms') ? value : value * 1000;
}
