import type { Mission } from '../../../libs/bundle/bundleTypes';
import type { Strings } from '../../../libs/i18n/constants/strings';

// The one word a mission row adds to its name. Done wins, as a done mission can no longer be lost.
export function selectMissionMark(
  mission: Mission,
  isDone: boolean,
  pointOfNoReturn: Mission | null,
  strings: Strings,
): string | undefined {
  if (isDone) {
    return strings.missionDone;
  }
  if (mission === pointOfNoReturn) {
    return strings.pointOfNoReturn;
  }
  return mission.missable ? strings.missable : undefined;
}
