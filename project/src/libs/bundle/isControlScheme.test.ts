import { describe, expect, it } from 'vitest';

import { CONTROL_SCHEMES } from './constants/controlVocabulary';
import { isControlScheme } from './isControlScheme';

describe('isControlScheme', () => {
  it('knows every value of this build and nothing else', () => {
    expect(CONTROL_SCHEMES.every(isControlScheme)).toBe(true);
    expect(isControlScheme('left_handed')).toBe(false);
  });
});
