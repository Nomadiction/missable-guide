import { BundleView } from '../libs/bundle/BundleView';
import { useStrings } from '../libs/i18n/useStrings';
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

// The form with five chapters is about 8 bars high at any width, so the sections below it do not jump once it comes.
// Only the height is matched: the bars do not take the form's shape.
const FORM_SKELETON_LINES = 8;

export function SettingsScreen() {
  const strings = useStrings();
  const settings = useChosenSettings();
  const { save } = useSettings();
  return (
    <>
      <ScreenTitle text={strings.settings} />
      <BundleView language={settings.language} skeletonLines={FORM_SKELETON_LINES}>
        {({ data }) => (
          <OnboardingSettingsForm
            initial={settings}
            chapterNumbers={data.chapters.map((chapter) => chapter.number)}
            onSubmit={save}
          />
        )}
      </BundleView>
      <Section title={strings.progressTitle}>
        <BundleView language={settings.language} skeletonLines={1}>
          {({ data, manifest }) => <ProgressTransfer data={data} replacements={manifest.replacements} />}
        </BundleView>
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
  );
}
