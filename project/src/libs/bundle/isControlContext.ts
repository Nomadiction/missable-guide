import { CONTROL_CONTEXTS, type ControlContext } from './constants/controlVocabulary';
import { isOneOf } from './isOneOf';

export function isControlContext(value: string): value is ControlContext {
  return isOneOf(CONTROL_CONTEXTS, value);
}
