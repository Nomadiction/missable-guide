import { useState } from 'react';

import { BundleView } from '../libs/bundle/BundleView';
import { useBundle } from '../libs/bundle/useBundle';
import { useStrings } from '../libs/i18n/useStrings';
import { ErrorState } from '../libs/kit/ErrorState';
import { LinkRow } from '../libs/kit/LinkRow';
import { RowList } from '../libs/kit/RowList';
import { ScreenTitle } from '../libs/kit/ScreenTitle';
import { Section } from '../libs/kit/Section';
import { buildPath } from '../libs/routing/buildPath';
import { useChosenSettings } from '../libs/settings/useChosenSettings';
import { useSettings } from '../libs/settings/useSettings';
import { OnboardingSettingsForm } from '../modules/onboarding/components/OnboardingSettingsForm';
import { ProgressTransfer } from '../modules/progress/components/ProgressTransfer';
import { ResetProgress } from '../modules/progress/components/ResetProgress';

export function SettingsScreen() {
  const strings = useStrings();
  const settings = useChosenSettings();
  const { change } = useSettings();
  const bundle = useBundle(settings.language);
  // Only the chapter numbers are read from it, the same in every language. A guide that does not load in the language
  // just picked would otherwise take away the question that leads back.
  const [formLanguage] = useState(settings.language);
  return (
    <>
      <ScreenTitle text={strings.settings} />
      <BundleView language={formLanguage}>
        {({ data }) => (
          <OnboardingSettingsForm
            settings={settings}
            chapterNumbers={data.chapters.map((chapter) => chapter.number)}
            onChange={change}
          />
        )}
      </BundleView>
      {/* The form's height is unknown until its answers come, so what stands under it waits for it and never moves. */}
      {bundle.status !== 'pending' && (
        <>
          <Section title={strings.progressTitle}>
            {/* In the language the questions stand in they say it themselves. */}
            {bundle.status === 'error' && settings.language !== formLanguage && (
              <ErrorState message={strings.guideFailed} retryLabel={strings.retry} onRetry={bundle.retry} />
            )}
            {bundle.status === 'ready' && (
              <ProgressTransfer data={bundle.data} replacements={bundle.manifest.replacements} />
            )}
            <ResetProgress />
          </Section>
          <Section title={strings.aboutGuideTitle}>
            <RowList label={strings.aboutGuideTitle}>
              <LinkRow to={buildPath('sources')} title={strings.sourcesPageTitle} icon="sources" />
              <LinkRow to={buildPath('patches')} title={strings.patchesTitle} icon="patches" />
              <LinkRow to={buildPath('about')} title={strings.aboutTitle} icon="about" />
            </RowList>
          </Section>
        </>
      )}
    </>
  );
}
