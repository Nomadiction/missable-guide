// Where a new screen comes from: deeper screens from the right, the one gone back to from the left, a section of the
// tabs from below.
export type ScreenSide = 'left' | 'right' | 'below';

// A new screen slides into place as it fades in. The animation runs on the box that stays, so the screen inside keeps
// its state. The timing comes from the motion tokens, which a player who asked for less motion has at zero.
export function enterScreen(element: HTMLElement | null, side: ScreenSide): void {
  // jsdom and old engines have no Web Animations: the screen then simply appears.
  if (!element || typeof element.animate !== 'function') {
    return;
  }
  const style = getComputedStyle(element);
  const duration = readMilliseconds(style.getPropertyValue('--motion-screen'));
  if (!(duration > 0)) {
    return;
  }
  const readToken = (name: string) => style.getPropertyValue(name).trim();
  const start = {
    left: `translateX(-${readToken('--motion-slide')})`,
    right: `translateX(${readToken('--motion-slide')})`,
    below: `translateY(${readToken('--motion-rise')})`,
  }[side];
  element.animate(
    [
      { opacity: 0, transform: start },
      { opacity: 1, transform: 'none' },
    ],
    { duration, easing: readToken('--motion-ease') || 'ease-out' },
  );
}

// The build minifies "180ms" to ".18s", so a token may come in either unit.
function readMilliseconds(token: string): number {
  const value = Number.parseFloat(token);
  return token.trim().endsWith('ms') ? value : value * 1000;
}
