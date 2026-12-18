import type { Fact } from '../../../libs/bundle/bundleTypes';
import { useSourcesApi } from '../../../libs/bundle/api/useSourcesApi';
import { useStrings } from '../../../libs/i18n/useStrings';
import { useBundleRetry } from '../../../libs/bundle/useBundleRetry';
import { ErrorState } from '../../../libs/kit/ErrorState';
import { Skeleton } from '../../../libs/kit/Skeleton';
import { FactFeedbackLink } from './FactFeedbackLink';
import { FactSourceList } from './FactSourceList';

const SKELETON_LINES = 2;

export interface FactSourcesProps {
  fact: Fact;
  patchTitle: string;
  sourcesFile: string;
}

// Mounted inside the "Where this comes from" disclosure, so the sources file loads on its first opening.
export function FactSources({ fact, patchTitle, sourcesFile }: FactSourcesProps) {
  const strings = useStrings();
  const sources = useSourcesApi(sourcesFile);
  const retryAfter = useBundleRetry();
  const sourcesError = sources.error;
  return (
    <>
      <p>{strings.factCheck(fact.confidence, fact.checked_at, patchTitle)}</p>
      {sources.isPending && <Skeleton label={strings.loadingSources} lines={SKELETON_LINES} />}
      {sourcesError && (
        <ErrorState
          message={strings.sourcesFailed}
          retryLabel={strings.retry}
          onRetry={() => retryAfter(sourcesError, sources.refetch)}
        />
      )}
      {sources.data && (
        <>
          <FactSourceList
            label={fact.variants.length > 0 ? strings.sourcesOfMain : strings.sources}
            sourceIds={fact.sources}
            sources={sources.data}
          />
          {fact.variants.map((variant) => (
            <FactSourceList
              key={variant.text}
              label={strings.sourcesOfVariant(variant.text)}
              sourceIds={variant.sources}
              sources={sources.data}
            />
          ))}
        </>
      )}
      {/* Outside the loaded block, so a report can be sent even when the sources fail to load. */}
      <FactFeedbackLink factId={fact.id} />
    </>
  );
}
