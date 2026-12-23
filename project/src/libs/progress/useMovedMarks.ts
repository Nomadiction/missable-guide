import { useEffect } from 'react';

import type { IdReplacement } from '../bundle/bundleTypes';
import { useProgress } from './useProgress';

// Every screen that shows marks moves them from renamed ids first, and a second run finds nothing to move.
export function useMovedMarks(replacements: IdReplacement[]): void {
  const { applyReplacements } = useProgress();
  useEffect(() => applyReplacements(replacements), [applyReplacements, replacements]);
}
