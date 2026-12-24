import { Navigate, useLocation, useNavigate } from 'react-router';

import { BEFORE_STORY } from '../libs/bundle/constants/chapters';
import { useLanguage } from '../libs/i18n/useLanguage';
import { readNextPath } from '../libs/routing/readNextPath';
import { SettingsLoadState } from '../libs/settings/SettingsLoadState';
import type { AppSettings } from '../libs/settings/settingsTypes';
import { useSettings } from '../libs/settings/useSettings';
import { OnboardingSteps } from '../modules/onboarding/components/OnboardingSteps';

export function WelcomeScreen() {
  const { status, settings: stored, setDraftLanguage, save, retry } = useSettings();
  const navigate = useNavigate();
  const nextPath = readNextPath(useLocation().state);
  const initial: AppSettings = { language: useLanguage(), chapter: BEFORE_STORY, spoilerMode: 'my-chapter' };
  const startGuide = async (settings: AppSettings) => {
    await save(settings);
    await navigate(nextPath, { replace: true });
  };
  // The questions stand outside the settings gate, so they wait for the stored answers themselves: a save over a
  // record that is still loading, or could not be read, would erase it.
  if (status !== 'ready') {
    return <SettingsLoadState status={status} onRetry={retry} />;
  }
  if (stored) {
    return <Navigate to={nextPath} replace />;
  }
  return <OnboardingSteps initial={initial} onLanguageChange={setDraftLanguage} onSubmit={startGuide} />;
}
