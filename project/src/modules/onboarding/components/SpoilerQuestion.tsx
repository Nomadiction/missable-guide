import { useStrings } from '../../../libs/i18n/useStrings';
import { ChoiceGroup } from '../../../libs/kit/ChoiceGroup';
import type { SpoilerMode } from '../../../libs/settings/settingsTypes';

export interface SpoilerQuestionProps {
  value: SpoilerMode;
  onChange: (spoilerMode: SpoilerMode) => void;
  // For a screen whose title already asks the question.
  isLegendHidden?: boolean;
}

export function SpoilerQuestion({ value, onChange, isLegendHidden = false }: SpoilerQuestionProps) {
  const strings = useStrings();
  return (
    <ChoiceGroup<SpoilerMode>
      legend={strings.spoilers}
      isLegendHidden={isLegendHidden}
      hint={value === 'all' ? strings.spoilersAllHint : strings.spoilersMyChapterHint}
      choices={[
        { value: 'my-chapter', label: strings.spoilersMyChapter },
        { value: 'all', label: strings.spoilersAll },
      ]}
      value={value}
      onChange={onChange}
      look="segments"
    />
  );
}
