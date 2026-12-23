import { BundleView } from '../libs/bundle/BundleView';
import { useStrings } from '../libs/i18n/useStrings';
import { HintText } from '../libs/kit/HintText';
import { ScreenHero } from '../libs/kit/ScreenHero';
import { ScreenTitle } from '../libs/kit/ScreenTitle';
import { useChosenSettings } from '../libs/settings/useChosenSettings';
import { ReferenceGroupList } from '../modules/reference/components/ReferenceGroupList';

export function ReferenceScreen() {
  const strings = useStrings();
  const settings = useChosenSettings();
  return (
    <>
      <ScreenHero>
        <ScreenTitle text={strings.referenceTitle} />
      </ScreenHero>
      <BundleView language={settings.language}>
        {({ data }) => (
          <>
            <HintText>{strings.guideSize(data.topics.length, data.facts.length)}</HintText>
            <ReferenceGroupList groups={data.groups} topics={data.topics} />
          </>
        )}
      </BundleView>
    </>
  );
}
