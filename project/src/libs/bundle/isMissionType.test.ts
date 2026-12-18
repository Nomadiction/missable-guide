import { describe, expect, it } from 'vitest';

import { MISSION_TYPES } from './constants/missionVocabulary';
import { isMissionType } from './isMissionType';

describe('isMissionType', () => {
  it('knows every value of this build and nothing else', () => {
    expect(MISSION_TYPES.every(isMissionType)).toBe(true);
    expect(isMissionType('side-gig')).toBe(false);
  });
});
