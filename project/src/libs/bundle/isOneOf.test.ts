import { describe, expect, it } from 'vitest';

import { isOneOf } from './isOneOf';

describe('isOneOf', () => {
  it('knows the listed values and nothing else', () => {
    expect(isOneOf(['press', 'hold'], 'hold')).toBe(true);
    expect(isOneOf(['press', 'hold'], 'tap')).toBe(false);
  });
});
