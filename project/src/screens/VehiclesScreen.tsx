import { BundleView } from '../libs/bundle/BundleView';
import { useStrings } from '../libs/i18n/useStrings';
import { HintText } from '../libs/kit/HintText';
import { ScreenTitle } from '../libs/kit/ScreenTitle';
import { useChosenSettings } from '../libs/settings/useChosenSettings';
import { VehicleList } from '../modules/vehicles/components/VehicleList';

export function VehiclesScreen() {
  const strings = useStrings();
  const settings = useChosenSettings();
  return (
    <>
      <ScreenTitle text={strings.vehiclesTitle} />
      <HintText>{strings.vehiclesHint}</HintText>
      <BundleView language={settings.language}>
        {({ data }) => <VehicleList label={strings.vehiclesTitle} vehicles={data.vehicles} settings={settings} />}
      </BundleView>
    </>
  );
}
