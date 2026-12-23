// The stored records of progress. Each is read on its own, so one that cannot be read leaves the others at work.
export const PROGRESS_RECORDS = ['counts', 'missions', 'facts', 'locations', 'steps'] as const;
