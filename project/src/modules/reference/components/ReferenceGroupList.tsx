import type { Topic } from '../../../libs/bundle/bundleTypes';
import { isTopicGroup } from '../../../libs/bundle/isTopicGroup';
import { useStrings } from '../../../libs/i18n/useStrings';
import { LinkTile } from '../../../libs/kit/LinkTile';
import { TileGrid } from '../../../libs/kit/TileGrid';
import { countBy } from '../../../libs/lists/countBy';
import { buildPath } from '../../../libs/routing/buildPath';
import { GROUP_ART } from '../constants/groupArt';

export interface ReferenceGroupListProps {
  groups: string[];
  topics: Topic[];
}

// Groups in the bundle's order. A group with no topic yet is left out, so the list never leads to an empty screen,
// and so is a group this build cannot name.
export function ReferenceGroupList({ groups, topics }: ReferenceGroupListProps) {
  const strings = useStrings();
  const counts = countBy(topics, (topic) => topic.group);
  return (
    <TileGrid label={strings.referenceTitle}>
      {groups
        .filter(isTopicGroup)
        .filter((group) => counts.has(group))
        .map((group) => (
          <LinkTile
            key={group}
            to={buildPath('group', { groupId: group })}
            title={strings.groupTitles[group]}
            meta={strings.topicCount(counts.get(group) ?? 0)}
            imageUrl={GROUP_ART[group]}
          />
        ))}
    </TileGrid>
  );
}
