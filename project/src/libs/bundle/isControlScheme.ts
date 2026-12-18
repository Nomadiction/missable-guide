import { CONTROL_SCHEMES, type ControlScheme } from './constants/controlVocabulary';
import { isOneOf } from './isOneOf';

export function isControlScheme(value: string): value is ControlScheme {
  return isOneOf(CONTROL_SCHEMES, value);
}
