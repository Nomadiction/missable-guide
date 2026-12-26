import { createContext } from 'react';

import type { Guide, IdReplacement } from '../bundle/bundleTypes';
import type { CollectedCounts, ProgressStatuses, StepMasks } from './progressTypes';
import type { SavedMarks } from './transfer/savedMarks';

export interface ProgressContextValue {
  statuses: ProgressStatuses;
  counts: CollectedCounts;
  doneMissions: ReadonlySet<string>;
  // Missable facts the player has dealt with, by fact id.
  doneFacts: ReadonlySet<string>;
  // Map points the player has been to, by location id.
  doneLocations: ReadonlySet<string>;
  stepMasks: StepMasks;
  // True while the marks on screen are newer than the last write that reached the storage.
  saveFailed: boolean;
  // Does nothing until the counts are read.
  saveCount: (collectionId: string, count: number) => void;
  // Takes back a count saved as `saved`. Does nothing once another device has made it a different one.
  undoCount: (collectionId: string, saved: number, previous: number) => void;
  // Does nothing until the marks are read.
  markMission: (missionId: string, done: boolean) => void;
  // Does nothing until the marks are read.
  markFact: (factId: string, done: boolean) => void;
  // Does nothing until the marks are read.
  markLocation: (locationId: string, done: boolean) => void;
  // A mask of 0 forgets the guide. Does nothing until the steps are read.
  saveSteps: (guideId: string, mask: number) => void;
  // Writes the marks on screen again after a failed save.
  retrySave: () => Promise<void>;
  retry: () => void;
  // Clears every mark. Rejects when the storage refuses.
  reset: () => Promise<void>;
  // Adds marks brought from another account. Rejects when some were not stored.
  addMarks: (marks: SavedMarks, guides: readonly Guide[]) => Promise<void>;
  // Moves marks from renamed ids to their new ids and stores them. Leaves alone a record not read yet.
  applyReplacements: (replacements: IdReplacement[]) => void;
}

export const ProgressContext = createContext<ProgressContextValue | null>(null);
