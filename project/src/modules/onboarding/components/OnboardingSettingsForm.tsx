import { useState, type FormEvent } from 'react';

import type { BundleLanguage } from '../../../libs/bundle/bundleTypes';
import { BEFORE_STORY } from '../../../libs/bundle/constants/chapters';
import { useStrings } from '../../../libs/i18n/useStrings';
import { Button } from '../../../libs/kit/Button';
import { ChoiceGroup, type Choice } from '../../../libs/kit/ChoiceGroup';
import { LiveRegion } from '../../../libs/kit/LiveRegion';
import { Notice } from '../../../libs/kit/Notice';
import { type AppSettings, type SpoilerMode } from '../../../libs/settings/settingsTypes';
import { STORY_DONE } from '../../../libs/settings/constants/storyDone';

const LANGUAGE_NAMES: Record<BundleLanguage, string> = { ru: 'Русский', en: 'English' };

export interface OnboardingSettingsFormProps {
  initial: AppSettings;
  chapterNumbers: number[];
  submitLabel: string;
  // Lets the first-launch screen speak the picked language before anything is stored.
  onLanguageChange?: (language: BundleLanguage) => void;
  onSubmit: (settings: AppSettings) => Promise<void>;
}

type SaveState = 'idle' | 'saving' | 'saved' | 'failed';

// The three first-launch questions on one screen. The settings screen reuses the form to change them.
export function OnboardingSettingsForm({
  initial,
  chapterNumbers,
  submitLabel,
  onLanguageChange,
  onSubmit,
}: OnboardingSettingsFormProps) {
  const strings = useStrings();
  const [settings, setSettings] = useState(initial);
  const [saveState, setSaveState] = useState<SaveState>('idle');

  const chapterChoices: Choice<string>[] = [
    { value: String(BEFORE_STORY), label: strings.notStarted },
    ...chapterNumbers.map((number) => ({ value: String(number), label: strings.chapter(number) })),
    { value: STORY_DONE, label: strings.storyDone },
  ];
  const updateAnswers = (change: Partial<AppSettings>) => {
    setSettings({ ...settings, ...change });
    setSaveState('idle');
  };
  const changeLanguage = (language: BundleLanguage) => {
    updateAnswers({ language });
    onLanguageChange?.(language);
  };
  const saveAnswers = async (event: FormEvent) => {
    event.preventDefault();
    setSaveState('saving');
    try {
      await onSubmit(settings);
      setSaveState('saved');
    } catch {
      setSaveState('failed');
    }
  };

  return (
    <form onSubmit={(event) => void saveAnswers(event)}>
      <ChoiceGroup<BundleLanguage>
        legend={strings.language}
        choices={(['ru', 'en'] as const).map((language) => ({
          value: language,
          label: LANGUAGE_NAMES[language],
          lang: language,
        }))}
        value={settings.language}
        onChange={changeLanguage}
        look="segments"
      />
      <ChoiceGroup
        legend={strings.chapterQuestion}
        choices={chapterChoices}
        value={String(settings.chapter)}
        onChange={(value) => updateAnswers({ chapter: value === STORY_DONE ? STORY_DONE : Number(value) })}
      />
      <ChoiceGroup<SpoilerMode>
        legend={strings.spoilers}
        hint={strings.spoilersHint}
        choices={[
          { value: 'my-chapter', label: strings.spoilersMyChapter },
          { value: 'all', label: strings.spoilersAll },
        ]}
        value={settings.spoilerMode}
        onChange={(spoilerMode) => updateAnswers({ spoilerMode })}
        look="segments"
      />
      {saveState === 'failed' && (
        <Notice tone="danger">
          <p>{strings.saveFailed}</p>
        </Notice>
      )}
      <LiveRegion>{saveState === 'saved' ? strings.saved : ''}</LiveRegion>
      <Button type="submit" wide disabled={saveState === 'saving'}>
        {saveState === 'saving' ? strings.saving : saveState === 'failed' ? strings.retry : submitLabel}
      </Button>
    </form>
  );
}
