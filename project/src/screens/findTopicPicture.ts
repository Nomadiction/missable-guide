import type { Topic } from '../libs/bundle/bundleTypes';
import { isTopicGroup } from '../libs/bundle/isTopicGroup';
import { CHAPTER_ART } from '../modules/chapters/constants/chapterArt';
import { GROUP_ART } from '../modules/reference/constants/groupArt';

// The frame of the topic's chapter, or our own picture of its group for a topic of no chapter.
export function findTopicPicture(topic: Topic | undefined): string | undefined {
  const frame = topic?.chapter && CHAPTER_ART[topic.chapter];
  return frame || (topic && isTopicGroup(topic.group) ? GROUP_ART[topic.group] : undefined);
}
