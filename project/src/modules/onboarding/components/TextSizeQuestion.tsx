import { useStrings } from '../../../libs/i18n/useStrings';
import { ChoiceGroup } from '../../../libs/kit/ChoiceGroup';
import { TEXT_SIZES } from '../../../libs/settings/constants/textSizes';
import type { TextSize } from '../../../libs/settings/settingsTypes';

export interface TextSizeQuestionProps {
  value: TextSize;
  onChange: (size: TextSize) => void;
}

// For a TV player who reads the phone from the arm of a sofa.
export function TextSizeQuestion({ value, onChange }: TextSizeQuestionProps) {
  const strings = useStrings();
  return (
    <ChoiceGroup
      legend={strings.textSizeTitle}
      choices={TEXT_SIZES.map((size) => ({ value: size, label: strings.textSizes[size] }))}
      value={value}
      onChange={onChange}
      look="segments"
    />
  );
}
