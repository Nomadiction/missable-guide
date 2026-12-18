import type { Mission, Topic, Trophy } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { Badge } from '../../../libs/kit/Badge';
import { BadgeList } from '../../../libs/kit/BadgeList';
import { Card } from '../../../libs/kit/Card';
import { LinkRow } from '../../../libs/kit/LinkRow';
import { RowList } from '../../../libs/kit/RowList';
import { buildPath } from '../../../libs/routing/buildPath';

export interface TrophyCardProps {
  trophy: Trophy;
  // The trophy's missions the player may see.
  missions: Mission[];
  // The topic its facts come from, where the sources are.
  topic: Topic | undefined;
}

export function TrophyCard({ trophy, missions, topic }: TrophyCardProps) {
  const strings = useStrings();
  return (
    <Card>
      <p>
        <strong>{trophy.title}</strong>
      </p>
      {trophy.disputed && (
        <BadgeList label={strings.recordTags}>
          <Badge text={strings.disputed} tone="danger" />
        </BadgeList>
      )}
      {(missions.length > 0 || topic) && (
        <RowList label={strings.trophyLinksOf(trophy.title)}>
          {missions.map((mission) => (
            <LinkRow
              key={mission.id}
              to={buildPath('mission', { missionId: mission.id })}
              title={mission.title}
              meta={strings.trophyMissionMeta}
            />
          ))}
          {topic && (
            <LinkRow
              to={buildPath('topic', { topicId: topic.id })}
              title={topic.title}
              meta={strings.trophyTopicMeta}
              hiddenContext={strings.forTrophy(trophy.title)}
            />
          )}
        </RowList>
      )}
    </Card>
  );
}
