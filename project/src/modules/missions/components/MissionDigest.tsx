import { useId, useRef } from 'react';
import { useSearchParams } from 'react-router';

import { useStrings } from '../../../libs/i18n/useStrings';
import { Button } from '../../../libs/kit/Button';
import { ProgressLine } from '../../../libs/kit/ProgressLine';
import { FLAG_ON, SEARCH_PARAMS } from '../../../libs/routing/constants/routes';
import { useSetSearchParam } from '../../../libs/routing/useSetSearchParam';
import { MissionList, type MissionListProps } from './MissionList';

export interface MissionDigestProps extends Omit<MissionListProps, 'hasTicks'> {
  // False until the done missions are read, or a count of none would stand in for them.
  isRead: boolean;
}

// Missions shown before the rest is asked for: those a player meets next.
const DIGEST_LENGTH = 3;

// The missions of a chapter as how many are done and the next few, with the whole list a tap away. The address keeps
// the list open, so the way back from a mission lands on the same row.
export function MissionDigest({ isRead, ...list }: MissionDigestProps) {
  const { label, missions, doneMissionIds } = list;
  const strings = useStrings();
  const listId = useId();
  const boxRef = useRef<HTMLDivElement>(null);
  const [searchParams] = useSearchParams();
  const setSearchParam = useSetSearchParam();
  const isOpen = searchParams.get(SEARCH_PARAMS.allMissions) === FLAG_ON;
  const doneCount = missions.filter(({ id }) => doneMissionIds.has(id)).length;
  const left = missions.filter(({ id }) => !doneMissionIds.has(id));
  const nextMissions = (left.length > 0 ? left : missions).slice(0, DIGEST_LENGTH);
  const toggleAll = () => {
    setSearchParam(SEARCH_PARAMS.allMissions, isOpen ? null : FLAG_ON, { flushSync: true });
    if (isOpen) {
      // The button was under a long list, so without this the screen would jump to whatever slid into its place.
      boxRef.current?.scrollIntoView({ block: 'nearest' });
    }
  };
  return (
    <div className="kit-stack" ref={boxRef}>
      {isRead && missions.length > 0 && (
        <ProgressLine
          title={strings.missionsDoneTitle}
          value={strings.missionsDoneOf(doneCount, missions.length)}
          share={doneCount / missions.length}
        />
      )}
      <div id={listId}>
        <MissionList {...list} label={label} missions={isOpen ? missions : nextMissions} />
      </div>
      {missions.length > DIGEST_LENGTH && (
        <Button variant="secondary" wide expanded={isOpen} controls={listId} onClick={toggleAll}>
          {isOpen ? strings.missionsShowNext : strings.missionsShowAll(missions.length)}
        </Button>
      )}
    </div>
  );
}
