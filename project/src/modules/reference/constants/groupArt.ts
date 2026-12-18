import type { TopicGroup } from '../../../libs/bundle/constants/topicGroups';
import { indexArtByName } from '../../../libs/art/indexArtByName';

// Pictures of topic groups, one WebP per group named by its id. A group without a file shows a plain tile.
export const GROUP_ART: Readonly<Partial<Record<TopicGroup, string>>> = indexArtByName(
  import.meta.glob<string>('../assets/groups/*.webp', { eager: true, query: '?url', import: 'default' }),
);
