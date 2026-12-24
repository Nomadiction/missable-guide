import { Navigate, useLocation, useNavigate } from 'react-router';

import { toRockstarFrame } from '../libs/art/toRockstarFrame';
import { BEFORE_STORY } from '../libs/bundle/constants/chapters';
import { useLanguage } from '../libs/i18n/useLanguage';
import { useStrings } from '../libs/i18n/useStrings';
import { readNextPath } from '../libs/routing/readNextPath';
import { SettingsLoadState } from '../libs/settings/SettingsLoadState';
import type { AppSettings } from '../libs/settings/settingsTypes';
import { useSettings } from '../libs/settings/useSettings';
import { PLACE_ART } from '../modules/map/constants/placeArt';
import { OnboardingSteps } from '../modules/onboarding/components/OnboardingSteps';

// Frames of places the box and the trailers already show, so none of them spoils the story.
const STEP_PLACES = { language: 'vice-city', story: 'leonida-keys', spoilers: 'grassrivers' } as const;

export function WelcomeScreen() {
  const strings = useStrings();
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
  const buildFrame = (placeId: string) => toRockstarFrame(PLACE_ART[placeId], strings.rockstarFrameCredit);
  return (
    <OnboardingSteps
      initial={initial}
      pictures={{
        language: buildFrame(STEP_PLACES.language),
        story: buildFrame(STEP_PLACES.story),
        spoilers: buildFrame(STEP_PLACES.spoilers),
      }}
      onLanguageChange={setDraftLanguage}
      onSubmit={startGuide}
    />
  );
}
