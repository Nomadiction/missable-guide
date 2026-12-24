import { useState } from 'react';

import type { BundleLanguage } from '../../../libs/bundle/bundleTypes';
import type { AppSettings } from '../../../libs/settings/settingsTypes';

export type AnswersSaveState = 'idle' | 'saving' | 'saved' | 'failed';

interface SettingsAnswersOptions {
  initial: AppSettings;
  // Lets the first-launch screen speak the picked language before anything is stored.
  onLanguageChange?: ((language: BundleLanguage) => void) | undefined;
  onSubmit: (settings: AppSettings) => Promise<void>;
}

// The answers a player is giving, and whether the last save of them went through.
export function useSettingsAnswers({ initial, onLanguageChange, onSubmit }: SettingsAnswersOptions) {
  const [answers, setAnswers] = useState(initial);
  const [saveState, setSaveState] = useState<AnswersSaveState>('idle');
  const updateAnswers = (change: Partial<AppSettings>) => {
    setAnswers({ ...answers, ...change });
    setSaveState('idle');
    if (change.language) {
      onLanguageChange?.(change.language);
    }
  };
  const saveAnswers = async () => {
    setSaveState('saving');
    try {
      await onSubmit(answers);
      setSaveState('saved');
    } catch {
      setSaveState('failed');
    }
  };
  return { answers, saveState, updateAnswers, saveAnswers };
}
