import { describe, expect, it } from 'vitest';

import { SETTING_AUDIENCES } from './constants/controlVocabulary';
import { isSettingAudience } from './isSettingAudience';

describe('isSettingAudience', () => {
  it('knows every value of this build and nothing else', () => {
    expect(SETTING_AUDIENCES.every(isSettingAudience)).toBe(true);
    expect(isSettingAudience('pro')).toBe(false);
  });
});
