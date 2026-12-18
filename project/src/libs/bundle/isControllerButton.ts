import { CONTROLLER_BUTTONS, type ControllerButton } from './constants/controllerInput';
import { isOneOf } from './isOneOf';

export function isControllerButton(value: string): value is ControllerButton {
  return isOneOf(CONTROLLER_BUTTONS, value);
}
