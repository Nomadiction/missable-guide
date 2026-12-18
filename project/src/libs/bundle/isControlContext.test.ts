import { describe, expect, it } from 'vitest';

import { CONTROL_CONTEXTS } from './constants/controlVocabulary';
import { isControlContext } from './isControlContext';

describe('isControlContext', () => {
  it('knows every value of this build and nothing else', () => {
    expect(CONTROL_CONTEXTS.every(isControlContext)).toBe(true);
    expect(isControlContext('jetpack')).toBe(false);
  });
});
