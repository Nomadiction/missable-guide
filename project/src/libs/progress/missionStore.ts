import type { KeyValueStorage } from '../storage/keyValueStorage';
import { MISSIONS_KEY } from './constants/progressKey';

// A record that cannot be read as a list of ids is treated as none, so a broken value never blocks the screen.
export async function readDoneMissions(storage: KeyValueStorage): Promise<string[]> {
  const stored = await storage.getItem(MISSIONS_KEY);
  if (!stored) {
    return [];
  }
  try {
    const value: unknown = JSON.parse(stored);
    return Array.isArray(value) ? value.filter((missionId): missionId is string => typeof missionId === 'string') : [];
  } catch {
    return [];
  }
}

export function writeDoneMissions(storage: KeyValueStorage, missionIds: string[]): Promise<void> {
  return storage.setItem(MISSIONS_KEY, JSON.stringify(missionIds));
}
