import { Fragment } from 'react';
import { Link, useParams } from 'react-router';

import { BookmarkToggle } from '../libs/bookmarks/BookmarkToggle';
import type { Mission } from '../libs/bundle/bundleTypes';
import type { ReadyBundle } from '../libs/bundle/BundleView';
import { BundleView } from '../libs/bundle/BundleView';
import { useStrings } from '../libs/i18n/useStrings';
import { ActionRow } from '../libs/kit/ActionRow';
import { FieldList } from '../libs/kit/FieldList';
import { LinkRow } from '../libs/kit/LinkRow';
import { MoreLink } from '../libs/kit/MoreLink';
import { Notice } from '../libs/kit/Notice';
import { RecordActions } from '../libs/kit/RecordActions';
import { RowList } from '../libs/kit/RowList';
import { useMovedIds } from '../libs/replacements/useMovedIds';
import { buildPath } from '../libs/routing/buildPath';
import { useChosenSettings } from '../libs/settings/useChosenSettings';
import { ShareLink } from '../libs/share/ShareLink';
import { keepShown } from '../libs/spoilers/keepShown';
import { CHAPTER_ART } from '../modules/chapters/constants/chapterArt';
import { GatedRecord } from '../modules/facts/components/GatedRecord';
import { RecordFacts } from '../modules/facts/components/RecordFacts';
import { sortByCloseness } from '../modules/missions/helpers/sortByCloseness';
import { describeMission, type MissionLinePart } from '../modules/missions/helpers/describeMission';
import { nameMission } from '../modules/missions/helpers/nameMission';
import { MissionDoneField } from '../modules/progress/components/MissionDoneField';
import { NotFoundScreen } from './NotFoundScreen';
import { useClosingWarning } from './useClosingWarning';

export function MissionScreen() {
  const settings = useChosenSettings();
  return <BundleView language={settings.language}>{(bundle) => <MissionContent bundle={bundle} />}</BundleView>;
}

function MissionContent({ bundle }: { bundle: ReadyBundle }) {
  const strings = useStrings();
  const settings = useChosenSettings();
  const { missionId = '' } = useParams();
  useMovedIds(bundle.manifest.replacements);
  const missionsById = new Map(bundle.data.missions.map((mission) => [mission.id, mission]));
  const mission = missionsById.get(missionId);
  if (!mission) {
    return <NotFoundScreen />;
  }
  const chapter = bundle.data.chapters.find((candidate) => candidate.id === mission.chapter);
  // The key closes the spoiler again when a link leads from one ending mission to another.
  return (
    <GatedRecord
      key={mission.id}
      record={mission}
      settings={settings}
      title={mission.title}
      neutralTitle={nameMission(mission, settings, strings)}
      imageUrl={CHAPTER_ART[mission.chapter]}
      eyebrow={chapter && strings.chapter(chapter.number)}
    >
      <MissionDetails bundle={bundle} mission={mission} missionsById={missionsById} />
    </GatedRecord>
  );
}

interface MissionDetailsProps {
  bundle: ReadyBundle;
  mission: Mission;
  missionsById: Map<string, Mission>;
}

function MissionDetails({ bundle, mission, missionsById }: MissionDetailsProps) {
  const strings = useStrings();
  const settings = useChosenSettings();
  const guide = keepShown(bundle.data.guides, settings).find(({ covers }) => covers.missions.includes(mission.id));
  const lines = describeMission(mission, missionsById, settings, strings);
  const warning = useClosingWarning(mission, bundle.data);
  return (
    <>
      {warning && (
        <Notice tone="warning">
          <p>
            <strong>{strings.pointOfNoReturn}</strong>
          </p>
          <p>{strings.closingMissionText(warning.leftCount)}</p>
          {warning.leftCount > 0 && (
            <MoreLink to={buildPath('chapter', { chapterNumber: String(warning.chapterNumber) })}>
              {strings.closingMissionLink}
            </MoreLink>
          )}
        </Notice>
      )}
      <RecordActions>
        <MissionDoneField missionId={mission.id} />
        <ActionRow>
          <BookmarkToggle kind="missions" id={mission.id} />
          <ShareLink kind="mission" id={mission.id} text={nameMission(mission, settings, strings)} />
        </ActionRow>
      </RecordActions>
      {guide && (
        <RowList label={strings.guidesTitle}>
          <LinkRow
            to={buildPath('guide', { guideId: guide.id })}
            title={strings.guideOpen}
            meta={strings.guideStepCount(guide.steps.length)}
          />
        </RowList>
      )}
      <FieldList items={lines.map((line) => ({ term: line.term, value: <MissionLineValue parts={line.parts} /> }))} />
      <RecordFacts
        factIds={sortByCloseness(mission.facts, bundle.data.missions)}
        facts={bundle.data.facts}
        patches={bundle.data.patches}
        sourcesFile={bundle.manifest.sources}
        settings={settings}
        guides={bundle.data.guides}
      />
    </>
  );
}

// A mission the player may open is a link, the rest of the line stays text.
function MissionLineValue({ parts }: { parts: MissionLinePart[] }) {
  return parts.map((part, index) => (
    // Parts are fixed for one render and a name may repeat, so the position is the key.
    <Fragment key={`${index}-${part.text}`}>
      {part.missionId ? <Link to={buildPath('mission', { missionId: part.missionId })}>{part.text}</Link> : part.text}
    </Fragment>
  ));
}
