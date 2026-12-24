import type { FormEvent } from 'react';

import { useStrings } from '../../../libs/i18n/useStrings';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { useSettingsAnswers } from '../hooks/useSettingsAnswers';
import { LanguageQuestion } from './LanguageQuestion';
import { SaveAnswersButton } from './SaveAnswersButton';
import { SaveAnswersStatus } from './SaveAnswersStatus';
import { SpoilerQuestion } from './SpoilerQuestion';
import { StoryQuestion } from './StoryQuestion';
import { TextSizeQuestion } from './TextSizeQuestion';

export interface OnboardingSettingsFormProps {
  initial: AppSettings;
  chapterNumbers: number[];
  onSubmit: (settings: AppSettings) => Promise<void>;
}

// The first-launch questions on one screen, for a player who changes an answer later, and the size of the text.
export function OnboardingSettingsForm({ initial, chapterNumbers, onSubmit }: OnboardingSettingsFormProps) {
  const strings = useStrings();
  const { answers, saveState, updateAnswers, saveAnswers } = useSettingsAnswers({ initial, onSubmit });
  const submitAnswers = (event: FormEvent) => {
    event.preventDefault();
    void saveAnswers();
  };
  return (
    <form onSubmit={submitAnswers}>
      <LanguageQuestion value={answers.language} onChange={(language) => updateAnswers({ language })} />
      <StoryQuestion
        chapterNumbers={chapterNumbers}
        value={answers.chapter}
        onChange={(chapter) => updateAnswers({ chapter })}
      />
      <SpoilerQuestion value={answers.spoilerMode} onChange={(spoilerMode) => updateAnswers({ spoilerMode })} />
      <TextSizeQuestion value={answers.textSize ?? 'normal'} onChange={(textSize) => updateAnswers({ textSize })} />
      <SaveAnswersStatus saveState={saveState} />
      <SaveAnswersButton label={strings.save} saveState={saveState} />
    </form>
  );
}
