import { BundleView } from '../libs/bundle/BundleView';
import { useStrings } from '../libs/i18n/useStrings';
import { ScreenTitle } from '../libs/kit/ScreenTitle';
import { useChosenSettings } from '../libs/settings/useChosenSettings';
import { ReferenceGroupList } from '../modules/reference/components/ReferenceGroupList';

export function ReferenceScreen() {
  const strings = useStrings();
  const settings = useChosenSettings();
  return (
    <>
      <ScreenTitle text={strings.referenceTitle} />
      <BundleView language={settings.language}>
        {({ data }) => <ReferenceGroupList groups={data.groups} topics={data.topics} />}
      </BundleView>
    </>
  );
}
