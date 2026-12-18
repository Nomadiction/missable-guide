import type { JSX } from 'react';

import type { ControllerButton } from '../../../libs/bundle/constants/controllerInput';
import { useStrings } from '../../../libs/i18n/useStrings';
import { KeyCap } from '../../../libs/kit/KeyCap';

// Own drawings of the four face symbols, stroked in the text colour so they follow the Telegram theme.
const FACE_SHAPES: Partial<Record<ControllerButton, JSX.Element>> = {
  cross: <path d="M5 5 L15 15 M15 5 L5 15" />,
  circle: <circle cx="10" cy="10" r="5.5" />,
  square: <rect x="4.5" y="4.5" width="11" height="11" />,
  triangle: <path d="M10 4 L16 15 L4 15 Z" />,
};

// One button as the player sees it on the controller: a face symbol drawn, any other button by its short label.
export function ButtonGlyph({ button }: { button: ControllerButton }) {
  const strings = useStrings();
  const shape = FACE_SHAPES[button];
  return shape ? (
    <KeyCap shape="round">
      <svg viewBox="0 0 20 20">{shape}</svg>
    </KeyCap>
  ) : (
    <KeyCap shape="square">{strings.buttonLabels[button]}</KeyCap>
  );
}
