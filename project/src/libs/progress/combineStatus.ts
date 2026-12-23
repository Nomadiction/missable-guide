import type { RecordStatus } from '../storage/recordStatus';
import type { ProgressRecord, ProgressStatuses } from './progressTypes';

// The state of the records a screen needs as one: it waits for all of them, and one that failed fails it.
export function combineStatus(statuses: ProgressStatuses, records: readonly ProgressRecord[]): RecordStatus {
  const needed = records.map((record) => statuses[record]);
  if (needed.includes('failed')) {
    return 'failed';
  }
  return needed.includes('loading') ? 'loading' : 'ready';
}
