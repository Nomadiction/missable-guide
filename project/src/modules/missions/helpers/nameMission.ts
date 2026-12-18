import type { Mission } from '../../../libs/bundle/bundleTypes';
import type { Strings } from '../../../libs/i18n/constants/strings';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { classifyFactVisibility } from '../../../libs/spoilers/classifyFactVisibility';

// A mission name can spoil a later chapter, so a closed mission is named by what it is, not by what it says.
export function nameMission(mission: Mission, settings: AppSettings, strings: Strings): string {
  return classifyFactVisibility(mission, settings) === 'shown' ? mission.title : strings.lockedMissionTitle;
}
