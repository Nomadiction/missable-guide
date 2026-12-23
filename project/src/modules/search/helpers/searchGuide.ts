import { findInIndex } from '../../../libs/textSearch/findInIndex';
import type { SearchIndex } from './buildSearchIndex';

// Below this many full matches the closest partial ones are listed after them.
const ENOUGH_RESULTS = 5;

// A plain scan, as docs/design/03-bundle.md "Поиск" explains.
export function searchGuide(query: string, index: SearchIndex) {
  return findInIndex(query, index, ENOUGH_RESULTS);
}
