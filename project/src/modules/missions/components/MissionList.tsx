import type { Mission } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { LinkRow } from '../../../libs/kit/LinkRow';
import { RowList } from '../../../libs/kit/RowList';
import { DoneMarkToggle } from '../../../libs/progress/DoneMarkToggle';
import { buildPath } from '../../../libs/routing/buildPath';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { nameMission } from '../helpers/nameMission';
import { selectMissionMark } from '../helpers/selectMissionMark';

export interface MissionListProps {
  label: string;
  missions: Mission[];
  settings: AppSettings;
  pointOfNoReturn: Mission | null;
  doneMissionIds: ReadonlySet<string>;
  // Puts a tick on every row but the point of no return, which only ends the list.
  hasTicks?: boolean;
}

// Missions in story order, each row with the mark of selectMissionMark.
export function MissionList({
  label,
  missions,
  settings,
  pointOfNoReturn,
  doneMissionIds,
  hasTicks = false,
}: MissionListProps) {
  const strings = useStrings();
  return (
    <RowList label={label}>
      {missions.map((mission) => {
        const isDone = doneMissionIds.has(mission.id);
        const mark = selectMissionMark(mission, isDone, pointOfNoReturn, strings);
        const title = nameMission(mission, settings, strings);
        return (
          <LinkRow
            key={mission.id}
            to={buildPath('mission', { missionId: mission.id })}
            title={title}
            {...(mark ? { meta: mark } : {})}
            action={
              hasTicks &&
              mission !== pointOfNoReturn && (
                <DoneMarkToggle kind="missions" id={mission.id} label={strings.doneNamed(title)} />
              )
            }
          />
        );
      })}
    </RowList>
  );
}
