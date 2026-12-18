import { CLOSING_EVENTS, type ClosingEvent } from './constants/missionVocabulary';
import { isOneOf } from './isOneOf';

export function isClosingEvent(value: string): value is ClosingEvent {
  return isOneOf(CLOSING_EVENTS, value);
}
