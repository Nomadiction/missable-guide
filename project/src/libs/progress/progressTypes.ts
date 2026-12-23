import type { RecordStatus } from '../storage/recordStatus';
import type { PROGRESS_RECORDS } from './constants/progressRecords';

// How many items of each collection the player has, by collection id. A missing id means none yet.
export type CollectedCounts = Record<string, number>;

export type ProgressRecord = (typeof PROGRESS_RECORDS)[number];

export type ProgressStatuses = Readonly<Record<ProgressRecord, RecordStatus>>;
