import { STRINGS, type Strings } from './constants/strings';
import { useLanguage } from './useLanguage';

export function useStrings(): Strings {
  return STRINGS[useLanguage()];
}
