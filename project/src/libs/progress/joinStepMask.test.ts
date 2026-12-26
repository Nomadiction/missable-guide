import { describe, expect, it } from 'vitest';

import { joinStepMask } from './joinStepMask';

describe('joinStepMask', () => {
  it('keeps the steps ticked on both devices', () => {
    expect(joinStepMask(0b001, 0b011, 0b101)).toBe(0b111);
  });

  it('clears a step cleared here and keeps the rest', () => {
    expect(joinStepMask(0b011, 0b001, 0b111)).toBe(0b101);
  });
});
