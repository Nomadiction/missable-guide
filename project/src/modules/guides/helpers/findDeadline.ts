import type { Guide, Mission } from '../../../libs/bundle/bundleTypes';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { classifyFactVisibility } from '../../../libs/spoilers/classifyFactVisibility';

export interface GuideDeadline {
  mission: Mission;
  // The chance ends before the mission starts, or exists only while it goes.
  kind: 'before' | 'during';
}

// The mission a guide is tied to, or none when its name would spoil a later chapter or the ending.
export function findDeadline(
  guide: Guide,
  missions: readonly Mission[],
  settings: AppSettings,
): GuideDeadline | undefined {
  const missionId = guide.when?.before ?? guide.when?.during;
  const mission = missions.find((candidate) => candidate.id === missionId);
  return mission && classifyFactVisibility(mission, settings) === 'shown'
    ? { mission, kind: guide.when?.before ? 'before' : 'during' }
    : undefined;
}
