import type { Topic } from '../libs/bundle/bundleTypes';
import { isTopicGroup } from '../libs/bundle/isTopicGroup';
import type { Strings } from '../libs/i18n/constants/strings';
import { type HeroPicture } from '../libs/kit/ScreenHero';
import { toRockstarFrame } from '../libs/art/toRockstarFrame';
import { CHAPTER_ART } from '../modules/chapters/constants/chapterArt';
import { GROUP_ART } from '../modules/reference/constants/groupArt';

// The frame of the topic's chapter, or our own picture of its group for a topic of no chapter.
export function findTopicPicture(topic: Topic | undefined, strings: Strings): HeroPicture | undefined {
  const frame = toRockstarFrame(topic?.chapter && CHAPTER_ART[topic.chapter], strings.rockstarFrameCredit);
  if (frame || !topic || !isTopicGroup(topic.group)) {
    return frame;
  }
  const imageUrl = GROUP_ART[topic.group];
  return imageUrl ? { imageUrl } : undefined;
}
