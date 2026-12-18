import { describe, expect, it } from 'vitest';

import { hasHistoryBehind } from './hasHistoryBehind';

describe('hasHistoryBehind', () => {
  it('is true only past the first entry of the app', () => {
    expect(hasHistoryBehind({ idx: 1 })).toBe(true);
    expect(hasHistoryBehind({ idx: 0 })).toBe(false);
    expect(hasHistoryBehind(null)).toBe(false);
    expect(hasHistoryBehind({ idx: '2' })).toBe(false);
  });
});
