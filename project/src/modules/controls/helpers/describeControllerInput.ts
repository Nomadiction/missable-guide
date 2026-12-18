import type { Strings } from '../../../libs/i18n/constants/strings';
import type { ControllerInput } from './parseControllerInput';

// The words a screen reader says for a binding drawn as glyphs: "hold L2", "L3 and R3 together".
export function describeControllerInput(input: ControllerInput, strings: Strings): string {
  const names = input.buttons.map((button) => strings.buttonNames[button]);
  const buttons = names.length > 1 ? strings.buttonsTogether(names) : names.join('');
  return strings.pressModes[input.mode](buttons);
}
