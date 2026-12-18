import { MISSION_TYPES, type MissionType } from './constants/missionVocabulary';
import { isOneOf } from './isOneOf';

export function isMissionType(value: string): value is MissionType {
  return isOneOf(MISSION_TYPES, value);
}
