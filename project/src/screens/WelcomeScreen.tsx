import { Navigate, useNavigate } from 'react-router';

import { BundleView } from '../libs/bundle/BundleView';
import { BEFORE_STORY } from '../libs/bundle/constants/chapters';
import { detectLanguage } from '../libs/i18n/detectLanguage';
import { useStrings } from '../libs/i18n/useStrings';
import { HintText } from '../libs/kit/HintText';
import { ScreenTitle } from '../libs/kit/ScreenTitle';
import { buildPath } from '../libs/routing/buildPath';
import { SettingsLoadState } from '../libs/settings/SettingsLoadState';
import type { AppSettings } from '../libs/settings/settingsTypes';
import { useSettings } from '../libs/settings/useSettings';
import { OnboardingSettingsForm } from '../modules/onboarding/components/OnboardingSettingsForm';

export function WelcomeScreen() {
  const strings = useStrings();
  const { status, settings: stored, save, retry } = useSettings();
  const navigate = useNavigate();
  const language = detectLanguage();
  const initial: AppSettings = { language, chapter: BEFORE_STORY, spoilerMode: 'my-chapter' };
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
      <ScreenTitle text={strings.welcomeTitle} />
      <HintText>{strings.welcomeIntro}</HintText>
      <BundleView language={language}>
        {({ data }) => (
          <OnboardingSettingsForm
            initial={initial}
            chapterNumbers={data.chapters.map((chapter) => chapter.number)}
            submitLabel={strings.start}
            onSubmit={startGuide}
          />
        )}
      </BundleView>
    </>
  );
}
