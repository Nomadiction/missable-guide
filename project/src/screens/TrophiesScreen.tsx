import { BundleView } from '../libs/bundle/BundleView';
import { useStrings } from '../libs/i18n/useStrings';
import { HintText } from '../libs/kit/HintText';
import { ScreenTitle } from '../libs/kit/ScreenTitle';
import { useChosenSettings } from '../libs/settings/useChosenSettings';
import { TrophyList } from '../modules/trophies/components/TrophyList';

export function TrophiesScreen() {
  const strings = useStrings();
  const settings = useChosenSettings();
  return (
    <>
      <ScreenTitle text={strings.trophiesTitle} />
      <HintText>{strings.trophiesHint}</HintText>
      <BundleView language={settings.language}>
        {({ data }) => (
          <TrophyList
            trophies={data.trophies}
            missions={data.missions}
            topics={data.topics}
            facts={data.facts}
            guides={data.guides}
            settings={settings}
          />
        )}
      </BundleView>
    </>
  );
}
