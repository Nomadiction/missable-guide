import { createContext } from 'react';

import type { IdReplacement } from '../bundle/bundleTypes';
import type { RecordStatus } from '../storage/recordStatus';
import type { CollectedCounts } from './progressTypes';

export interface ProgressContextValue {
  status: RecordStatus;
  counts: CollectedCounts;
  doneMissions: ReadonlySet<string>;
  // True while the marks on screen are newer than the last write that reached the storage.
  saveFailed: boolean;
  // True once a mark was dropped because another device changed the marks first.
  changedElsewhere: boolean;
  dismissChangedElsewhere: () => void;
  // Does nothing until the counts are read.
  saveCount: (collectionId: string, count: number) => void;
  // Does nothing until the marks are read.
  markMission: (missionId: string, done: boolean) => void;
  // Writes the marks on screen again after a failed save.
  retrySave: () => void;
  retry: () => void;
  // Clears every mark. Rejects when the storage refuses.
  reset: () => Promise<void>;
  // Moves marks from renamed ids to their new ids and stores them. Does nothing until the marks are read.
  applyReplacements: (replacements: IdReplacement[]) => void;
}

export const ProgressContext = createContext<ProgressContextValue | null>(null);
