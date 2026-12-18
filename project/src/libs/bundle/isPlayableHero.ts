import { PLAYABLE_HEROES, type PlayableHero } from './constants/missionVocabulary';
import { isOneOf } from './isOneOf';

export function isPlayableHero(value: string): value is PlayableHero {
  return isOneOf(PLAYABLE_HEROES, value);
}
