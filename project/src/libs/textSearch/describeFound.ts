import type { Strings } from '../i18n/constants/strings';

// The status line of a search: how much is found and whether it is what was typed or only close to it.
export function describeFound(found: number, isExact: boolean, query: string, strings: Strings): string {
  if (found === 0) {
    return strings.searchNothing(query.trim());
  }
  return isExact ? strings.searchFound(found) : strings.searchFoundSimilar(found);
}
