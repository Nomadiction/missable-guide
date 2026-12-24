import type { CollectedCounts, StepMasks } from '../progressTypes';

// Every mark of the player as plain values, one field per stored record.
export interface SavedMarks {
  counts: CollectedCounts;
  missions: string[];
  facts: string[];
  locations: string[];
  steps: StepMasks;
}
