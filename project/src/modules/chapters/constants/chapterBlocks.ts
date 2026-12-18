import type { TopicGroup } from '../../../libs/bundle/constants/topicGroups';

// The chapter screen is about urgency, so it shows the first few tips and leaves the rest to the topics.
export const MAX_CHAPTER_TIPS = 5;

// The topic group the home screen offers before the story: buttons and settings are what a first evening needs.
export const PREGAME_TOPIC_GROUP: TopicGroup = 'controls';

// Topics the home screen offers once the story is done: money after the story and the way to 100%.
export const POSTGAME_TOPIC_IDS = ['postgame-money', 'completion-100'] as const;
