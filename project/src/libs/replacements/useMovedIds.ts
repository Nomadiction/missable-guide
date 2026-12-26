import { useEffect } from 'react';

import type { IdReplacement } from '../bundle/bundleTypes';
import { useBookmarks } from '../bookmarks/useBookmarks';
import { useProgress } from '../progress/useProgress';

// Every screen that shows marks or bookmarks moves them from renamed ids first, and a second run finds nothing to move.
export function useMovedIds(replacements: IdReplacement[]): void {
  const { applyReplacements } = useProgress();
  const { moveBookmarks } = useBookmarks();
  useEffect(() => applyReplacements(replacements), [applyReplacements, replacements]);
  useEffect(() => moveBookmarks(replacements), [moveBookmarks, replacements]);
}
