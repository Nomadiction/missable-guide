import type { Fact, PatchInfo } from '../../../libs/bundle/bundleTypes';
import { mapPatchTitles } from '../../../libs/bundle/mapPatchTitles';
import { useStrings } from '../../../libs/i18n/useStrings';
import { Section } from '../../../libs/kit/Section';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { FactList } from './FactList';

export interface RecordFactsProps {
  factIds: string[];
  facts: Fact[];
  patches: PatchInfo[];
  sourcesFile: string;
  settings: AppSettings;
}

// The facts a record rests on, under their own heading, as the same cards as everywhere else.
export function RecordFacts({ factIds, facts, patches, sourcesFile, settings }: RecordFactsProps) {
  const strings = useStrings();
  const ids = new Set(factIds);
  return (
    <Section title={strings.recordFactsTitle}>
      <FactList
        facts={facts.filter((fact) => ids.has(fact.id))}
        settings={settings}
        patchTitles={mapPatchTitles(patches)}
        sourcesFile={sourcesFile}
      />
    </Section>
  );
}
