import { describe, expect, it } from 'vitest';

import { MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { isPointClosed } from './isPointClosed';

describe('isPointClosed', () => {
  it('closes a point after its last chapter and after the story, and never one without such a chapter', () => {
    const point = { available_until: 'chapter-2' };
    expect(isPointClosed(point, MAIN_FILE.chapters, { chapter: 2 })).toBe(false);
    expect(isPointClosed(point, MAIN_FILE.chapters, { chapter: 3 })).toBe(true);
    expect(isPointClosed(point, MAIN_FILE.chapters, { chapter: 'done' })).toBe(true);
    expect(isPointClosed({}, MAIN_FILE.chapters, { chapter: 'done' })).toBe(false);
  });
});
