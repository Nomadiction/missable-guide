import type { Ending, Fact } from '../libs/bundle/bundleTypes';
import { BundleView, type ReadyBundle } from '../libs/bundle/BundleView';
import { mapPatchTitles } from '../libs/bundle/mapPatchTitles';
import { useStrings } from '../libs/i18n/useStrings';
import { HintText } from '../libs/kit/HintText';
import { ScreenTitle } from '../libs/kit/ScreenTitle';
import { Section } from '../libs/kit/Section';
import { useMovedIds } from '../libs/replacements/useMovedIds';
import { useChosenSettings } from '../libs/settings/useChosenSettings';
import { EndingCard } from '../modules/endings/components/EndingCard';
import { EndingSpoiler } from '../modules/facts/components/EndingSpoiler';
import { FactCard } from '../modules/facts/components/FactCard';
import { FactList } from '../modules/facts/components/FactList';

export function EndingsScreen() {
  const strings = useStrings();
  const settings = useChosenSettings();
  return (
    <>
      <ScreenTitle text={strings.endingsTitle} />
      <HintText>{strings.endingsHint}</HintText>
      <BundleView language={settings.language}>{(bundle) => <EndingsContent bundle={bundle} />}</BundleView>
    </>
  );
}

// Every ending is a closed card in any mode, and opening it shows only the facts of that ending. A fact shared by
// several endings names the others' conditions, so it stays closed in a block of its own after them.
function EndingsContent({ bundle }: { bundle: ReadyBundle }) {
  const strings = useStrings();
  useMovedIds(bundle.manifest.replacements);
  const settings = useChosenSettings();
  const { endings, facts, patches } = bundle.data;
  const sharedIds = new Set(
    facts
      .filter((fact) => endings.filter((ending) => ending.facts.includes(fact.id)).length > 1)
      .map((fact) => fact.id),
  );
  const patchTitles = mapPatchTitles(patches);
  const shared = facts.filter((fact) => sharedIds.has(fact.id));
  return (
    <>
      {endings.map((ending, index) => (
        <EndingSpoiler
          key={ending.id}
          number={index + 1}
          text={strings.closedEnding(index + 1)}
          label={strings.revealEndingCard}
        >
          <Section title={ending.title}>
            <EndingCard ending={ending} />
            <EndingFacts
              ending={ending}
              facts={facts.filter((fact) => ending.facts.includes(fact.id) && !sharedIds.has(fact.id))}
              patchTitles={patchTitles}
              sourcesFile={bundle.manifest.sources}
            />
          </Section>
        </EndingSpoiler>
      ))}
      {shared.length > 0 && (
        <Section title={strings.endingsSharedTitle}>
          <FactList
            facts={shared}
            settings={settings}
            patchTitles={patchTitles}
            sourcesFile={bundle.manifest.sources}
          />
        </Section>
      )}
    </>
  );
}

interface EndingFactsProps {
  ending: Ending;
  facts: Fact[];
  patchTitles: Map<string, string>;
  sourcesFile: string;
}

// The player opened this ending, so its own facts show at once instead of asking for a second tap each.
function EndingFacts({ ending, facts, patchTitles, sourcesFile }: EndingFactsProps) {
  const strings = useStrings();
  if (facts.length === 0) {
    return null;
  }
  return (
    <Section title={strings.endingFactsTitle(ending.title)}>
      {facts.map((fact) => (
        <FactCard
          key={fact.id}
          fact={fact}
          patchTitle={patchTitles.get(fact.patch) ?? fact.patch}
          sourcesFile={sourcesFile}
        />
      ))}
    </Section>
  );
}
