import { describe, expect, it } from 'vitest';

import { isGroupDone } from './isGroupDone';

describe('isGroupDone', () => {
  it('waits for every point of the marker', () => {
    expect(isGroupDone([{ isDone: true }, { isDone: true }])).toBe(true);
    expect(isGroupDone([{ isDone: true }, { isDone: false }])).toBe(false);
  });
});
