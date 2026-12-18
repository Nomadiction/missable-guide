import type { Strings } from '../../../libs/i18n/constants/strings';

// The data writes a switch as true or false and a slider as a number, the screen says them in words and digits.
export function formatSettingValue(value: string | number | boolean, strings: Strings): string {
  if (typeof value === 'boolean') {
    return value ? strings.settingOn : strings.settingOff;
  }
  return String(value);
}
