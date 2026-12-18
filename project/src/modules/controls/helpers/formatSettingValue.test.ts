import { describe, expect, it } from 'vitest';

import { STRINGS } from '../../../libs/i18n/constants/strings';
import { formatSettingValue } from './formatSettingValue';

describe('formatSettingValue', () => {
  it('says a switch in words and keeps numbers and menu names as they are', () => {
    expect(formatSettingValue(true, STRINGS.ru)).toBe('вкл');
    expect(formatSettingValue(false, STRINGS.en)).toBe('Off');
    expect(formatSettingValue(0, STRINGS.ru)).toBe('0');
    expect(formatSettingValue('Classic', STRINGS.en)).toBe('Classic');
  });
});
