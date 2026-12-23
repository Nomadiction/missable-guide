import type { ReadyBundle } from '../../../libs/bundle/BundleView';
import type { Guide } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { Section } from '../../../libs/kit/Section';
import { ProgressReadNotice } from '../../../libs/progress/ProgressReadNotice';
import { useMovedMarks } from '../../../libs/progress/useMovedMarks';
import { useChosenSettings } from '../../../libs/settings/useChosenSettings';
import { keepShown } from '../../../libs/spoilers/keepShown';
import { GuideList } from './GuideList';

export interface GuideSectionProps {
  bundle: ReadyBundle;
  // Which guides belong on the screen. Those closed by spoilers are left out here.
  guides: Guide[];
}

// The guides of a screen under their own heading, or nothing when it has none the player may read.
export function GuideSection({ bundle, guides }: GuideSectionProps) {
  const strings = useStrings();
  const settings = useChosenSettings();
  useMovedMarks(bundle.manifest.replacements);
  const shown = keepShown(guides, settings);
  if (shown.length === 0) {
    return null;
  }
  return (
    <Section title={strings.guidesTitle}>
      <ProgressReadNotice records={['facts', 'missions', 'steps']} />
      <GuideList label={strings.guidesTitle} guides={shown} missions={bundle.data.missions} settings={settings} />
    </Section>
  );
}
