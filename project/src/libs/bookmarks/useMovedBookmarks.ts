import { useEffect } from 'react';

import type { IdReplacement } from '../bundle/bundleTypes';
import { useBookmarks } from './useBookmarks';

// A screen that shows mission bookmarks moves them from renamed ids first, the same way as the done marks.
export function useMovedBookmarks(replacements: IdReplacement[]): void {
  const { moveBookmarks } = useBookmarks();
  useEffect(() => moveBookmarks(replacements), [moveBookmarks, replacements]);
}
