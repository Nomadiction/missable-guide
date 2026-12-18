import { describe, expect, it, vi } from 'vitest';

import { riseIn } from './riseIn';

const buildBox = (duration: string) => {
  const box = document.createElement('div');
  box.style.setProperty('--motion-screen', duration);
  box.style.setProperty('--motion-rise', '0.375rem');
  box.style.setProperty('--motion-ease', 'linear');
  const animate = vi.fn();
  box.animate = animate;
  document.body.append(box);
  return { box, animate };
};

describe('riseIn', () => {
  it('rises the box from below and fades it in over the screen duration', () => {
    const { box, animate } = buildBox('180ms');
    riseIn(box);
    expect(animate).toHaveBeenCalledWith(
      [
        { opacity: 0, transform: 'translateY(0.375rem)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 180, easing: 'linear' },
    );
  });

  it('reads a duration the build wrote in seconds', () => {
    const { box, animate } = buildBox('.18s');
    riseIn(box);
    expect(animate).toHaveBeenCalledWith(expect.any(Array), expect.objectContaining({ duration: 180 }));
  });

  it('does not move at all when the motion tokens are at zero for reduced motion', () => {
    const { box, animate } = buildBox('0ms');
    riseIn(box);
    expect(animate).not.toHaveBeenCalled();
  });
});
