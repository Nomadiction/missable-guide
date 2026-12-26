import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { LanguageQuestion } from './LanguageQuestion';
import { SpoilerQuestion } from './SpoilerQuestion';
import { StoryQuestion } from './StoryQuestion';
import { TextSizeQuestion } from './TextSizeQuestion';

export interface OnboardingSettingsFormProps {
  settings: AppSettings;
  chapterNumbers: number[];
  onChange: (picked: Partial<AppSettings>) => void;
}

// The first-launch questions on one screen, for a player who changes an answer later, and the size of the text. A pick
// counts at once, as in the settings of Telegram: with a save button, leaving the screen would lose it.
export function OnboardingSettingsForm({ settings, chapterNumbers, onChange }: OnboardingSettingsFormProps) {
  return (
    <>
      <LanguageQuestion value={settings.language} onChange={(language) => onChange({ language })} />
      <StoryQuestion
        chapterNumbers={chapterNumbers}
        value={settings.chapter}
        onChange={(chapter) => onChange({ chapter })}
      />
      <SpoilerQuestion value={settings.spoilerMode} onChange={(spoilerMode) => onChange({ spoilerMode })} />
      <TextSizeQuestion value={settings.textSize ?? 'normal'} onChange={(textSize) => onChange({ textSize })} />
    </>
  );
}
