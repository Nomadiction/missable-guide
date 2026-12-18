import { isControllerButton } from '../../../libs/bundle/isControllerButton';
import { useStrings } from '../../../libs/i18n/useStrings';
import { KeyCap } from '../../../libs/kit/KeyCap';
import { KeyCombo } from '../../../libs/kit/KeyCombo';
import { VisuallyHidden } from '../../../libs/kit/VisuallyHidden';
import { ButtonGlyph } from './ButtonGlyph';

// A cheat code: buttons pressed one after another, drawn in a row and read as a list of directions.
export function InputSequence({ steps }: { steps: string[] }) {
  const strings = useStrings();
  const names = steps.map((step) => (isControllerButton(step) ? strings.sequenceNames[step] : step));
  return (
    <KeyCombo>
      <VisuallyHidden>{strings.cheatSequence(names)}</VisuallyHidden>
      {/* The same button repeats in a code, so the position is part of the key. */}
      {steps.map((step, index) =>
        isControllerButton(step) ? (
          <ButtonGlyph key={`${index}-${step}`} button={step} />
        ) : (
          <KeyCap key={`${index}-${step}`} shape="square">
            {step}
          </KeyCap>
        ),
      )}
    </KeyCombo>
  );
}
