import type { Source } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { ExternalLink } from '../../../libs/telegram/ExternalLink';
import { PairRow } from '../../../libs/kit/PairRow';
import { RowList } from '../../../libs/kit/RowList';
import { listFanDatabases } from '../helpers/listFanDatabases';

// Fan bases the facts rely on, each with a link, as NiaDB asked for one.
export function FanDatabaseList({ label, sources }: { label: string; sources: Source[] }) {
  const strings = useStrings();
  return (
    <RowList label={label}>
      {listFanDatabases(sources).map((base) => (
        <PairRow
          key={base.url}
          start={<ExternalLink href={base.url}>{base.name}</ExternalLink>}
          end={strings.sourceCount(base.sourceCount)}
        />
      ))}
    </RowList>
  );
}
