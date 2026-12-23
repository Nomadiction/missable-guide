import type { Fact, Guide, PatchInfo } from '../../../libs/bundle/bundleTypes';
import { mapPatchTitles } from '../../../libs/bundle/mapPatchTitles';
import { useStrings } from '../../../libs/i18n/useStrings';
import { Section } from '../../../libs/kit/Section';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { FactList } from './FactList';

export interface RecordFactsProps {
  // In the order to show them.
  factIds: string[];
  facts: Fact[];
  patches: PatchInfo[];
  sourcesFile: string;
  settings: AppSettings;
  guides?: Guide[];
}

// The facts a record rests on, under their own heading, as the same cards as everywhere else.
export function RecordFacts({ factIds, facts, patches, sourcesFile, settings, guides = [] }: RecordFactsProps) {
  const strings = useStrings();
  const factsById = new Map(facts.map((fact) => [fact.id, fact]));
  return (
    <Section title={strings.recordFactsTitle}>
      <FactList
        facts={factIds.flatMap((id) => factsById.get(id) ?? [])}
        settings={settings}
        patchTitles={mapPatchTitles(patches)}
        sourcesFile={sourcesFile}
        guides={guides}
      />
    </Section>
  );
}
