import { useSourcesApi } from '../libs/bundle/api/useSourcesApi';
import { BundleView, type ReadyBundle } from '../libs/bundle/BundleView';
import { useBundleRetry } from '../libs/bundle/useBundleRetry';
import { useStrings } from '../libs/i18n/useStrings';
import { BulletList } from '../libs/kit/BulletList';
import { ErrorState } from '../libs/kit/ErrorState';
import { ExternalLink } from '../libs/telegram/ExternalLink';
import { HintText } from '../libs/kit/HintText';
import { ScreenTitle } from '../libs/kit/ScreenTitle';
import { Section } from '../libs/kit/Section';
import { ScreenSkeleton } from '../libs/kit/ScreenSkeleton';
import { useChosenSettings } from '../libs/settings/useChosenSettings';
import { FanDatabaseList } from '../modules/about/components/FanDatabaseList';
import { SourceTierList } from '../modules/about/components/SourceTierList';
import { CC_BY_URL, GTADB_URL } from '../modules/about/constants/mapDataLinks';

// Loading bars, one per source tier.
const SKELETON_LINES = 4;

// How facts are checked, what the source tiers mean and which fan bases the guide stands on.
export function SourcesScreen() {
  const strings = useStrings();
  const settings = useChosenSettings();
  return (
    <>
      <ScreenTitle text={strings.sourcesPageTitle} />
      <HintText>{strings.sourcesPageIntro}</HintText>
      <Section title={strings.howWeCheckTitle}>
        <BulletList
          label={strings.howWeCheckTitle}
          items={strings.howWeCheck.map((text, index) => ({ id: String(index), text }))}
        />
      </Section>
      <BundleView language={settings.language}>{(bundle) => <SourceCounts bundle={bundle} />}</BundleView>
    </>
  );
}

function SourceCounts({ bundle }: { bundle: ReadyBundle }) {
  const strings = useStrings();
  const sources = useSourcesApi(bundle.manifest.sources);
  const retryAfter = useBundleRetry();
  if (sources.error) {
    const error = sources.error;
    return (
      <ErrorState
        message={strings.sourcesFailed}
        retryLabel={strings.retry}
        onRetry={() => retryAfter(error, sources.refetch)}
      />
    );
  }
  if (!sources.data) {
    return <ScreenSkeleton label={strings.loadingSources} lines={SKELETON_LINES} />;
  }
  const list = [...sources.data.values()];
  return (
    <>
      <Section title={strings.sourceTiersTitle}>
        <SourceTierList label={strings.sourceTiersTitle} sources={list} />
      </Section>
      <Section title={strings.fanDatabasesTitle}>
        <FanDatabaseList label={strings.fanDatabasesTitle} sources={list} />
      </Section>
      <Section title={strings.mapDataTitle}>
        <p>{strings.mapDataAttribution(bundle.manifest.attribution)}</p>
        <p>{strings.mapTilesAttribution}</p>
        <p>
          <ExternalLink href={GTADB_URL}>gtadb.org</ExternalLink>
        </p>
        <p>
          <ExternalLink href={CC_BY_URL}>{strings.licenceCcBy}</ExternalLink>
        </p>
      </Section>
      <Section title={strings.picturesTitle}>
        <p>{strings.picturesAttribution}</p>
      </Section>
    </>
  );
}
