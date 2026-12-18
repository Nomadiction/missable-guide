import type { KeyValueStorage } from '../storage/keyValueStorage';
import { PROGRESS_KEY } from './constants/progressKey';
import type { CollectedCounts } from './progressTypes';

// A record that cannot be read as counts is treated as none, so a broken value never blocks the screen.
export async function readProgress(storage: KeyValueStorage): Promise<CollectedCounts> {
  const stored = await storage.getItem(PROGRESS_KEY);
  if (!stored) {
    return {};
  }
  try {
    return parseCounts(JSON.parse(stored));
  } catch {
    return {};
  }
}

export function writeProgress(storage: KeyValueStorage, counts: CollectedCounts): Promise<void> {
  return storage.setItem(PROGRESS_KEY, JSON.stringify(counts));
}

function parseCounts(value: unknown): CollectedCounts {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return {};
  }
  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, number] => Number.isInteger(entry[1]) && (entry[1] as number) >= 0,
    ),
  );
}
