import { Navigate, useNavigate } from 'react-router';

import { BundleView } from '../libs/bundle/BundleView';
import { BEFORE_STORY } from '../libs/bundle/constants/chapters';
import { detectLanguage } from '../libs/i18n/detectLanguage';
import { useLanguage } from '../libs/i18n/useLanguage';
import { useStrings } from '../libs/i18n/useStrings';
import { HintText } from '../libs/kit/HintText';
import { ScreenHero } from '../libs/kit/ScreenHero';
import { toRockstarFrame } from '../libs/art/toRockstarFrame';
import { ScreenTitle } from '../libs/kit/ScreenTitle';
import { buildPath } from '../libs/routing/buildPath';
import { SettingsLoadState } from '../libs/settings/SettingsLoadState';
import type { AppSettings } from '../libs/settings/settingsTypes';
import { useSettings } from '../libs/settings/useSettings';
import { PLACE_ART } from '../modules/map/constants/placeArt';
import { OnboardingSettingsForm } from '../modules/onboarding/components/OnboardingSettingsForm';

// The place whose frame greets the player. It spoils nothing: the game opens with its name on the box.
const WELCOME_PLACE = 'vice-city';

export function WelcomeScreen() {
  const strings = useStrings();
  const { status, settings: stored, setDraftLanguage, save, retry } = useSettings();
  const navigate = useNavigate();
  const initial: AppSettings = { language: useLanguage(), chapter: BEFORE_STORY, spoilerMode: 'my-chapter' };
  const startGuide = async (settings: AppSettings) => {
    await save(settings);
    await navigate(buildPath('home'), { replace: true });
  };
  // The questions stand outside the settings gate, so they wait for the stored answers themselves: a save over a
  // record that is still loading, or could not be read, would erase it.
  if (status !== 'ready') {
    return <SettingsLoadState status={status} onRetry={retry} />;
  }
  if (stored) {
    return <Navigate to={buildPath('home')} replace />;
  }
  return (
    <>
      <ScreenHero picture={toRockstarFrame(PLACE_ART[WELCOME_PLACE], strings.rockstarFrameCredit)}>
        <ScreenTitle text={strings.welcomeTitle} />
      </ScreenHero>
      <HintText>{strings.welcomeIntro}</HintText>
      {/* Only the chapter numbers are read here, the same in every language, so a guide in the picked language that does
      not load cannot take the form and its answers away. */}
      <BundleView language={detectLanguage()}>
        {({ data }) => (
          <OnboardingSettingsForm
            initial={initial}
            chapterNumbers={data.chapters.map((chapter) => chapter.number)}
            submitLabel={strings.start}
            onLanguageChange={setDraftLanguage}
            onSubmit={startGuide}
          />
        )}
      </BundleView>
    </>
  );
}
