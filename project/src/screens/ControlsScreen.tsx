import { useSearchParams } from 'react-router';

import type { MainFile } from '../libs/bundle/bundleTypes';
import { BundleView } from '../libs/bundle/BundleView';
import { CONTROL_SCHEMES, type ControlScheme } from '../libs/bundle/constants/controlVocabulary';
import { isControlScheme } from '../libs/bundle/isControlScheme';
import { useStrings } from '../libs/i18n/useStrings';
import { ChoiceGroup } from '../libs/kit/ChoiceGroup';
import { HintText } from '../libs/kit/HintText';
import { ScreenTitle } from '../libs/kit/ScreenTitle';
import { Section } from '../libs/kit/Section';
import { SEARCH_PARAMS } from '../libs/routing/constants/routes';
import { useSetSearchParam } from '../libs/routing/useSetSearchParam';
import { useChosenSettings } from '../libs/settings/useChosenSettings';
import { classifyFactVisibility } from '../libs/spoilers/classifyFactVisibility';
import { BindingList } from '../modules/controls/components/BindingList';
import { groupBindingsByContext } from '../modules/controls/helpers/groupBindingsByContext';
import { GroupTopicsSection } from '../modules/reference/components/GroupTopicsSection';

const DEFAULT_SCHEME: ControlScheme = 'default';

export function ControlsScreen() {
  const strings = useStrings();
  const settings = useChosenSettings();
  return (
    <>
      <ScreenTitle text={strings.controlsTitle} />
      <BundleView language={settings.language}>{({ data }) => <ControlsContent data={data} />}</BundleView>
    </>
  );
}

function ControlsContent({ data }: { data: MainFile }) {
  const strings = useStrings();
  const settings = useChosenSettings();
  const [searchParams] = useSearchParams();
  const setSearchParam = useSetSearchParam();
  // The scheme lives in the address, so a reload or a shared link keeps it.
  const chosen = searchParams.get(SEARCH_PARAMS.scheme) ?? DEFAULT_SCHEME;
  const scheme = isControlScheme(chosen) ? chosen : DEFAULT_SCHEME;
  const bindings = data.controls.filter(
    (binding) => binding.scheme === scheme && classifyFactVisibility(binding, settings) === 'shown',
  );
  const chooseScheme = (next: ControlScheme) => setSearchParam(SEARCH_PARAMS.scheme, next);
  return (
    <>
      <ChoiceGroup
        legend={strings.controlSchemeLegend}
        choices={CONTROL_SCHEMES.map((value) => ({ value, label: strings.controlSchemes[value] }))}
        value={scheme}
        onChange={chooseScheme}
        look="segments"
      />
      {scheme !== DEFAULT_SCHEME && <HintText>{strings.schemeChangesOnly}</HintText>}
      {groupBindingsByContext(bindings, strings).map((group) => (
        <Section key={group.key} title={group.title}>
          <BindingList label={group.title} bindings={group.bindings} />
        </Section>
      ))}
      <GroupTopicsSection data={data} group="controls" title={strings.controlsSourcesTitle} />
    </>
  );
}
