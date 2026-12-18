import { isClosingEvent } from '../../../libs/bundle/isClosingEvent';
import { isMissionType } from '../../../libs/bundle/isMissionType';
import { isPlayableHero } from '../../../libs/bundle/isPlayableHero';
import type { Mission } from '../../../libs/bundle/bundleTypes';
import type { Strings } from '../../../libs/i18n/constants/strings';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { classifyFactVisibility } from '../../../libs/spoilers/classifyFactVisibility';
import { nameMission } from './nameMission';

// A piece of a line: plain text, or the name of a mission the player may open.
export interface MissionLinePart {
  text: string;
  missionId?: string;
}

export interface MissionLine {
  term: string;
  parts: MissionLinePart[];
}

const LIST_SEPARATOR = ', ';

// The lines of a mission card, each left out when the bundle does not know it.
export function describeMission(
  mission: Mission,
  missionsById: Map<string, Mission>,
  settings: AppSettings,
  strings: Strings,
): MissionLine[] {
  const lines: MissionLine[] = [];
  const say = (term: string, text: string) => lines.push({ term, parts: [{ text }] });
  // A mission of a later chapter keeps its place under a neutral name and is not a link, since its screen is only a
  // stub. An ending mission links under the neutral name, since its screen opens by a tap.
  const refer = (other: Mission): MissionLinePart => {
    const visibility = classifyFactVisibility(other, settings);
    if (visibility === 'until-chapter') {
      return { text: strings.lockedMissionTitle };
    }
    return { text: nameMission(other, settings, strings), missionId: other.id };
  };
  if (isMissionType(mission.type)) {
    say(strings.missionTypeTerm, strings.missionTypes[mission.type]);
  }
  if (mission.giver) {
    say(strings.missionGiverTerm, mission.giver);
  }
  if (mission.playable && isPlayableHero(mission.playable)) {
    say(strings.missionHeroTerm, strings.heroes[mission.playable]);
  }
  const prerequisites = (mission.prerequisites ?? []).flatMap((id) => missionsById.get(id) ?? []);
  if (prerequisites.length > 0) {
    lines.push({
      term: strings.missionBeforeTerm,
      parts: prerequisites.flatMap((prerequisite, index) => [
        ...(index > 0 ? [{ text: LIST_SEPARATOR }] : []),
        refer(prerequisite),
      ]),
    });
  }
  lines.push({ term: strings.missionGoneTerm, parts: describeClosing(mission, missionsById, strings, refer) });
  return lines;
}

function describeClosing(
  mission: Mission,
  missionsById: Map<string, Mission>,
  strings: Strings,
  refer: (other: Mission) => MissionLinePart,
): MissionLinePart[] {
  if (mission.missable === undefined) {
    return [{ text: strings.missableUnknown }];
  }
  if (!mission.missable) {
    return [{ text: strings.missableNo }];
  }
  const closing = mission.closes_when;
  if (closing !== undefined && isClosingEvent(closing)) {
    return [{ text: strings.closingEvents[closing] }];
  }
  const closingMission = closing === undefined ? undefined : missionsById.get(closing);
  if (!closingMission) {
    return [{ text: strings.missableYes }];
  }
  return [{ text: `${strings.closesWithMission} ` }, refer(closingMission)];
}
