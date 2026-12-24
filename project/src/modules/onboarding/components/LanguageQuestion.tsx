import type { BundleLanguage } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { ChoiceGroup } from '../../../libs/kit/ChoiceGroup';

// Each name in its own language, so a player finds theirs whatever the screen speaks.
const LANGUAGE_CHOICES = [
  { value: 'ru', label: 'Русский', lang: 'ru' },
  { value: 'en', label: 'English', lang: 'en' },
] as const;

export interface LanguageQuestionProps {
  value: BundleLanguage;
  onChange: (language: BundleLanguage) => void;
}

export function LanguageQuestion({ value, onChange }: LanguageQuestionProps) {
  const strings = useStrings();
  return (
    <ChoiceGroup<BundleLanguage>
      legend={strings.language}
      choices={LANGUAGE_CHOICES}
      value={value}
      onChange={onChange}
      look="segments"
    />
  );
}
