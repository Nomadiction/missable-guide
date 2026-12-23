import type { Guide, Mission } from '../../../libs/bundle/bundleTypes';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { classifyFactVisibility } from '../../../libs/spoilers/classifyFactVisibility';

// The mission that ends the chance, or none when its name would spoil a later chapter or the ending.
export function findDueMission(guide: Guide, missions: readonly Mission[], settings: AppSettings): Mission | undefined {
  const mission = missions.find((candidate) => candidate.id === guide.when?.before);
  return mission && classifyFactVisibility(mission, settings) === 'shown' ? mission : undefined;
}
