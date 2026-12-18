import { SETTING_AUDIENCES, type SettingAudience } from './constants/controlVocabulary';
import { isOneOf } from './isOneOf';

export function isSettingAudience(value: string): value is SettingAudience {
  return isOneOf(SETTING_AUDIENCES, value);
}
