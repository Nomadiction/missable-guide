import { Fragment } from 'react';

import { COMBO_SEPARATOR } from '../../../libs/bundle/constants/controllerInput';
import { useStrings } from '../../../libs/i18n/useStrings';
import { KeyCombo } from '../../../libs/kit/KeyCombo';
import { VisuallyHidden } from '../../../libs/kit/VisuallyHidden';
import { describeControllerInput } from '../helpers/describeControllerInput';
import { parseControllerInput } from '../helpers/parseControllerInput';
import { ButtonGlyph } from './ButtonGlyph';

// A binding drawn as controller glyphs, with its words for a screen reader. Unknown notation stays as text.
export function ControllerInputView({ input }: { input: string }) {
  const strings = useStrings();
  const parsed = parseControllerInput(input);
  if (!parsed) {
    return <KeyCombo>{input}</KeyCombo>;
  }
  return (
    <KeyCombo mode={strings.pressModeLabels[parsed.mode]}>
      <VisuallyHidden>{describeControllerInput(parsed, strings)}</VisuallyHidden>
      {parsed.buttons.map((button, index) => (
        <Fragment key={button}>
          {index > 0 && <span aria-hidden="true">{COMBO_SEPARATOR}</span>}
          <ButtonGlyph button={button} />
        </Fragment>
      ))}
    </KeyCombo>
  );
}
