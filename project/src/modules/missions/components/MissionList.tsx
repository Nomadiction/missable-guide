import type { Mission } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { LinkRow } from '../../../libs/kit/LinkRow';
import { RowList } from '../../../libs/kit/RowList';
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
}

// Missions in story order, each row with the mark of selectMissionMark.
export function MissionList({ label, missions, settings, pointOfNoReturn, doneMissionIds }: MissionListProps) {
  const strings = useStrings();
  return (
    <RowList label={label}>
      {missions.map((mission) => {
        const mark = selectMissionMark(mission, doneMissionIds.has(mission.id), pointOfNoReturn, strings);
        return (
          <LinkRow
            key={mission.id}
            to={buildPath('mission', { missionId: mission.id })}
            title={nameMission(mission, settings, strings)}
            {...(mark ? { meta: mark } : {})}
          />
        );
      })}
    </RowList>
  );
}
