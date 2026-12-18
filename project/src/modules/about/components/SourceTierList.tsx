import type { Source } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { PairRow } from '../../../libs/kit/PairRow';
import { RowList } from '../../../libs/kit/RowList';
import { countBy } from '../../../libs/lists/countBy';
import { SOURCE_TIERS } from '../../../libs/bundle/constants/sourceTiers';

// What each tier is and how many sources of it the guide stands on.
export function SourceTierList({ label, sources }: { label: string; sources: Source[] }) {
  const strings = useStrings();
  const counts = countBy(sources, (source) => source.tier);
  return (
    <RowList label={label}>
      {SOURCE_TIERS.map((tier) => (
        <PairRow key={tier} start={strings.sourceTierNames[tier]} end={strings.sourceCount(counts.get(tier) ?? 0)} />
      ))}
    </RowList>
  );
}
