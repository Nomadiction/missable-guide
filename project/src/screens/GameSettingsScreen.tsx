import { BundleView } from '../libs/bundle/BundleView';
import { useStrings } from '../libs/i18n/useStrings';
import { HintText } from '../libs/kit/HintText';
import { ScreenTitle } from '../libs/kit/ScreenTitle';
import { useChosenSettings } from '../libs/settings/useChosenSettings';
import { classifyFactVisibility } from '../libs/spoilers/classifyFactVisibility';
import { SettingCard } from '../modules/controls/components/SettingCard';
import { GroupTopicsSection } from '../modules/reference/components/GroupTopicsSection';

export function GameSettingsScreen() {
  const strings = useStrings();
  const settings = useChosenSettings();
  return (
    <>
      <ScreenTitle text={strings.gameSettingsTitle} />
      <HintText>{strings.gameSettingsHint}</HintText>
      <BundleView language={settings.language}>
        {({ data }) => (
          <>
            {data.settings
              .filter((setting) => classifyFactVisibility(setting, settings) === 'shown')
              .map((setting) => (
                <SettingCard key={setting.id} setting={setting} />
              ))}
            <GroupTopicsSection data={data} group="controls" title={strings.controlsSourcesTitle} />
          </>
        )}
      </BundleView>
    </>
  );
}
