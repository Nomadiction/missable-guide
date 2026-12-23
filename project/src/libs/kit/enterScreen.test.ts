import { describe, expect, it, vi } from 'vitest';

import { enterScreen, type ScreenSide } from './enterScreen';

const buildBox = (duration: string) => {
  const box = document.createElement('div');
  box.style.setProperty('--motion-screen', duration);
  box.style.setProperty('--motion-rise', '0.625rem');
  box.style.setProperty('--motion-slide', '2.5rem');
  box.style.setProperty('--motion-ease', 'linear');
  const animate = vi.fn();
  box.animate = animate;
  document.body.append(box);
  return { box, animate };
};

describe('enterScreen', () => {
  it.each<[ScreenSide, string]>([
    ['right', 'translateX(2.5rem)'],
    ['left', 'translateX(-2.5rem)'],
    ['below', 'translateY(0.625rem)'],
  ])('brings the box in from the %s and fades it in over the screen duration', (side, transform) => {
    const { box, animate } = buildBox('280ms');
    enterScreen(box, side);
    expect(animate).toHaveBeenCalledWith(
      [
        { opacity: 0, transform },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 280, easing: 'linear' },
    );
  });

  it('reads a duration the build wrote in seconds', () => {
    const { box, animate } = buildBox('.28s');
    enterScreen(box, 'below');
    expect(animate).toHaveBeenCalledWith(expect.any(Array), expect.objectContaining({ duration: 280 }));
  });

  it('does not move at all when the motion tokens are at zero for reduced motion', () => {
    const { box, animate } = buildBox('0ms');
    enterScreen(box, 'right');
    expect(animate).not.toHaveBeenCalled();
  });
});
