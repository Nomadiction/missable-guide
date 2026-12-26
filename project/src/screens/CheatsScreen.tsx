import { BundleView, type ReadyBundle } from '../libs/bundle/BundleView';
import { mapPatchTitles } from '../libs/bundle/mapPatchTitles';
import { useStrings } from '../libs/i18n/useStrings';
import { ScreenTitle } from '../libs/kit/ScreenTitle';
import { Section } from '../libs/kit/Section';
import { useMovedIds } from '../libs/replacements/useMovedIds';
import { useChosenSettings } from '../libs/settings/useChosenSettings';
import { classifyFactVisibility } from '../libs/spoilers/classifyFactVisibility';
import { CheatList } from '../modules/controls/components/CheatList';
import { CheatWarnings } from '../modules/controls/components/CheatWarnings';
import { CHEAT_GUIDE_FACT_IDS } from '../modules/controls/constants/cheatGuide';
import { FactList } from '../modules/facts/components/FactList';
import { GroupTopicsSection } from '../modules/reference/components/GroupTopicsSection';

export function CheatsScreen() {
  const strings = useStrings();
  const settings = useChosenSettings();
  return (
    <>
      <ScreenTitle text={strings.cheatsTitle} />
      <BundleView language={settings.language}>{(bundle) => <CheatsContent bundle={bundle} />}</BundleView>
    </>
  );
}

function CheatsContent({ bundle }: { bundle: ReadyBundle }) {
  const strings = useStrings();
  useMovedIds(bundle.manifest.replacements);
  const settings = useChosenSettings();
  const { data } = bundle;
  const cheats = data.cheats.filter((cheat) => classifyFactVisibility(cheat, settings) === 'shown');
  const factsById = new Map(data.facts.map((fact) => [fact.id, fact]));
  const guideFacts = CHEAT_GUIDE_FACT_IDS.flatMap((id) => factsById.get(id) ?? []);
  return (
    <>
      <CheatWarnings cheats={cheats} />
      {guideFacts.length > 0 && (
        <Section title={strings.cheatsHowTitle}>
          <FactList
            facts={guideFacts}
            settings={settings}
            patchTitles={mapPatchTitles(data.patches)}
            sourcesFile={bundle.manifest.sources}
          />
        </Section>
      )}
      <Section title={strings.cheatsListTitle}>
        <CheatList label={strings.cheatsListTitle} cheats={cheats} facts={data.facts} />
      </Section>
      <GroupTopicsSection data={data} group="controls" title={strings.controlsSourcesTitle} />
    </>
  );
}
