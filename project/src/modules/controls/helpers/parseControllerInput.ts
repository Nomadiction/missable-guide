import {
  COMBO_SEPARATOR,
  MODE_SEPARATOR,
  PRESS_MODES,
  type ControllerButton,
  type PressMode,
} from '../../../libs/bundle/constants/controllerInput';
import { isControllerButton } from '../../../libs/bundle/isControllerButton';
import { isOneOf } from '../../../libs/bundle/isOneOf';

export interface ControllerInput {
  mode: PressMode;
  // Pressed together, in the order the data names them.
  buttons: ControllerButton[];
}

// Reads "hold:L2" or "L3+R3". Returns null for notation this build cannot draw, so the screen shows the raw text.
export function parseControllerInput(input: string): ControllerInput | null {
  const separatorAt = input.indexOf(MODE_SEPARATOR);
  const mode = separatorAt === -1 ? 'press' : input.slice(0, separatorAt);
  const buttons = input.slice(separatorAt + 1).split(COMBO_SEPARATOR);
  if (!isOneOf(PRESS_MODES, mode) || !buttons.every(isControllerButton)) {
    return null;
  }
  return { mode, buttons };
}
