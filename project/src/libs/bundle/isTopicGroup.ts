import { TOPIC_GROUPS, type TopicGroup } from './constants/topicGroups';
import { isOneOf } from './isOneOf';

export function isTopicGroup(value: string): value is TopicGroup {
  return isOneOf(TOPIC_GROUPS, value);
}
