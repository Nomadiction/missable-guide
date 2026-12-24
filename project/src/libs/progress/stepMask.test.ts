import { describe, expect, it } from 'vitest';

import { buildFullMask, changeStep, hasStep } from './stepMask';

describe('step mask', () => {
  it('keeps every step under its own bit, up to the last number allowed', () => {
    const mask = changeStep(changeStep(0, 1, true), 30, true);
    expect(mask).toBe(1 + 2 ** 29);
    expect([1, 2, 29, 30].filter((number) => hasStep(mask, number))).toEqual([1, 30]);
  });

  it('takes a step back without touching the others', () => {
    expect(changeStep(0b111, 2, false)).toBe(0b101);
    expect(changeStep(0b101, 2, false)).toBe(0b101);
  });

  it('counts the steps the guide has now, whatever their numbers', () => {
    const steps = [1, 4, 2].map((n) => ({ n, text: '', facts: [] }));
    expect(buildFullMask(steps)).toBe(0b1011);
  });
});
