import type { AppSettings } from '../settings/settingsTypes';
import { classifyFactVisibility, type SpoilerFields } from './classifyFactVisibility';

// The records the player may read now, each judged by its own spoiler level.
export function keepShown<T extends SpoilerFields>(records: T[], settings: AppSettings): T[] {
  return records.filter((record) => classifyFactVisibility(record, settings) === 'shown');
}
