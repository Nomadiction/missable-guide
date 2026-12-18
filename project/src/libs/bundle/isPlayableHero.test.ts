import { describe, expect, it } from 'vitest';

import { PLAYABLE_HEROES } from './constants/missionVocabulary';
import { isPlayableHero } from './isPlayableHero';

describe('isPlayableHero', () => {
  it('knows every value of this build and nothing else', () => {
    expect(PLAYABLE_HEROES.every(isPlayableHero)).toBe(true);
    expect(isPlayableHero('niko')).toBe(false);
  });
});
