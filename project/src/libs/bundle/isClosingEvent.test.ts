import { describe, expect, it } from 'vitest';

import { CLOSING_EVENTS } from './constants/missionVocabulary';
import { isClosingEvent } from './isClosingEvent';

describe('isClosingEvent', () => {
  it('knows every value of this build and nothing else', () => {
    expect(CLOSING_EVENTS.every(isClosingEvent)).toBe(true);
    expect(isClosingEvent('finale-2')).toBe(false);
  });
});
