import { useId } from 'react';

import type { Source } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { PlainLinkList } from '../../../libs/kit/PlainLinkList';
import { ExternalLink } from '../../../libs/telegram/ExternalLink';

export interface FactSourceListProps {
  label: string;
  sourceIds: string[];
  sources: Map<string, Source>;
}

export function FactSourceList({ label, sourceIds, sources }: FactSourceListProps) {
  const strings = useStrings();
  const captionId = useId();
  // A visible caption, so a disputed fact's lists say which version each one backs.
  return (
    <>
      <p id={captionId}>{label}</p>
      <PlainLinkList labelledBy={captionId}>
        {sourceIds.map((sourceId) => {
          const source = sources.get(sourceId);
          return (
            <li key={sourceId}>
              {source ? (
                <>
                  <ExternalLink href={source.url}>{source.name}</ExternalLink>
                  {strings.sourceTier(source.tier)}
                </>
              ) : (
                sourceId
              )}
            </li>
          );
        })}
      </PlainLinkList>
    </>
  );
}
