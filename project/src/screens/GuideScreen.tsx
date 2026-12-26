import { useParams } from 'react-router';

import { BookmarkToggle } from '../libs/bookmarks/BookmarkToggle';
import type { Guide } from '../libs/bundle/bundleTypes';
import type { ReadyBundle } from '../libs/bundle/BundleView';
import { BundleView } from '../libs/bundle/BundleView';
import { useStrings } from '../libs/i18n/useStrings';
import { ActionRow } from '../libs/kit/ActionRow';
import { Disclosure } from '../libs/kit/Disclosure';
import { GUIDE_MARK_RECORDS } from '../libs/progress/constants/guideMarkRecords';
import { ProgressReadNotice } from '../libs/progress/ProgressReadNotice';
import { useMovedIds } from '../libs/replacements/useMovedIds';
import { useChosenSettings } from '../libs/settings/useChosenSettings';
import { ShareLink } from '../libs/share/ShareLink';
import { GatedRecord } from '../modules/facts/components/GatedRecord';
import { RecordFacts } from '../modules/facts/components/RecordFacts';
import { GuideBadges } from '../modules/guides/components/GuideBadges';
import { GuideDetails } from '../modules/guides/components/GuideDetails';
import { findDeadline } from '../modules/guides/helpers/findDeadline';
import { buildPointLink } from '../modules/map/helpers/buildPointLink';
import { findTopicPicture } from './findTopicPicture';
import { NotFoundScreen } from './NotFoundScreen';

// One thing to do from start to end: `#/guide/<id>`.
export function GuideScreen() {
  const settings = useChosenSettings();
  return <BundleView language={settings.language}>{(bundle) => <GuideContent bundle={bundle} />}</BundleView>;
}

function GuideContent({ bundle }: { bundle: ReadyBundle }) {
  const strings = useStrings();
  const settings = useChosenSettings();
  const { guideId = '' } = useParams();
  useMovedIds(bundle.manifest.replacements);
  const guide = bundle.data.guides.find((candidate) => candidate.id === guideId);
  if (!guide) {
    return <NotFoundScreen />;
  }
  const topic = bundle.data.topics.find((candidate) => candidate.id === guide.topic);
  // The key closes the spoiler again when a link leads from one ending guide to another.
  return (
    <GatedRecord
      key={guide.id}
      record={guide}
      settings={settings}
      title={guide.title}
      neutralTitle={strings.lockedGuideTitle}
      imageUrl={findTopicPicture(topic)}
      headline={<GuideBadges guide={guide} deadline={findDeadline(guide, bundle.data.missions, settings)} />}
    >
      <GuideContents bundle={bundle} guide={guide} />
    </GatedRecord>
  );
}

function GuideContents({ bundle, guide }: { bundle: ReadyBundle; guide: Guide }) {
  const strings = useStrings();
  const settings = useChosenSettings();
  const { data, manifest } = bundle;
  const record = GUIDE_MARK_RECORDS[guide.mark.kind];
  const location = data.locations.find((candidate) => candidate.id === guide.where?.location);
  return (
    <>
      <ProgressReadNotice records={['steps', record]} />
      <GuideDetails
        guide={guide}
        deadlineMission={findDeadline(guide, data.missions, settings)?.mission}
        mapLink={location && buildPointLink(location, settings)}
      />
      <ActionRow>
        <BookmarkToggle kind={record} id={guide.mark.id} />
        <ShareLink kind="guide" id={guide.id} text={guide.title} />
      </ActionRow>
      <Disclosure label={strings.guideSources(guide.facts.length)}>
        <RecordFacts
          factIds={guide.facts}
          facts={data.facts}
          patches={data.patches}
          sourcesFile={manifest.sources}
          settings={settings}
        />
      </Disclosure>
    </>
  );
}
