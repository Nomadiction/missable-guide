import { useParams } from 'react-router';

import { BookmarkToggle } from '../libs/bookmarks/BookmarkToggle';
import { useMovedBookmarks } from '../libs/bookmarks/useMovedBookmarks';
import type { Guide } from '../libs/bundle/bundleTypes';
import type { ReadyBundle } from '../libs/bundle/BundleView';
import { BundleView } from '../libs/bundle/BundleView';
import { useStrings } from '../libs/i18n/useStrings';
import { ActionRow } from '../libs/kit/ActionRow';
import { Disclosure } from '../libs/kit/Disclosure';
import { GUIDE_MARK_RECORDS } from '../libs/progress/constants/guideMarkRecords';
import { ProgressReadNotice } from '../libs/progress/ProgressReadNotice';
import { useMovedMarks } from '../libs/progress/useMovedMarks';
import { useChosenSettings } from '../libs/settings/useChosenSettings';
import { ShareLink } from '../libs/share/ShareLink';
import { GatedRecord } from '../modules/facts/components/GatedRecord';
import { RecordFacts } from '../modules/facts/components/RecordFacts';
import { GuideBadges } from '../modules/guides/components/GuideBadges';
import { GuideDetails } from '../modules/guides/components/GuideDetails';
import { findDueMission } from '../modules/guides/helpers/findDueMission';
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
  useMovedMarks(bundle.manifest.replacements);
  useMovedBookmarks(bundle.manifest.replacements);
  const guide = bundle.data.guides.find((candidate) => candidate.id === guideId);
  if (!guide) {
    return <NotFoundScreen />;
  }
  const dueMission = findDueMission(guide, bundle.data.missions, settings);
  const topic = bundle.data.topics.find((candidate) => candidate.id === guide.topic);
  // The key closes the spoiler again when a link leads from one ending guide to another.
  return (
    <GatedRecord
      key={guide.id}
      record={guide}
      settings={settings}
      title={guide.title}
      neutralTitle={strings.lockedGuideTitle}
      picture={findTopicPicture(topic, strings)}
      headline={<GuideBadges guide={guide} dueTitle={dueMission?.title} />}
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
        dueMission={findDueMission(guide, data.missions, settings)}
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
