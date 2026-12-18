import { Fragment } from 'react';
import { Link, useParams } from 'react-router';

import { BookmarkToggle } from '../libs/bookmarks/BookmarkToggle';
import { useMovedBookmarks } from '../libs/bookmarks/useMovedBookmarks';
import type { Mission } from '../libs/bundle/bundleTypes';
import type { ReadyBundle } from '../libs/bundle/BundleView';
import { BundleView } from '../libs/bundle/BundleView';
import { useStrings } from '../libs/i18n/useStrings';
import { RecordActions } from '../libs/kit/RecordActions';
import { FieldList } from '../libs/kit/FieldList';
import { useMovedMarks } from '../libs/progress/useMovedMarks';
import { buildPath } from '../libs/routing/buildPath';
import { useChosenSettings } from '../libs/settings/useChosenSettings';
import { GatedRecord } from '../modules/facts/components/GatedRecord';
import { RecordFacts } from '../modules/facts/components/RecordFacts';
import { describeMission, type MissionLinePart } from '../modules/missions/helpers/describeMission';
import { nameMission } from '../modules/missions/helpers/nameMission';
import { MissionDoneField } from '../modules/progress/components/MissionDoneField';
import { NotFoundScreen } from './NotFoundScreen';

export function MissionScreen() {
  const settings = useChosenSettings();
  return <BundleView language={settings.language}>{(bundle) => <MissionContent bundle={bundle} />}</BundleView>;
}

function MissionContent({ bundle }: { bundle: ReadyBundle }) {
  const strings = useStrings();
  const settings = useChosenSettings();
  const { missionId = '' } = useParams();
  useMovedMarks(bundle.manifest.replacements);
  useMovedBookmarks(bundle.manifest.replacements);
  const missionsById = new Map(bundle.data.missions.map((mission) => [mission.id, mission]));
  const mission = missionsById.get(missionId);
  if (!mission) {
    return <NotFoundScreen />;
  }
  // The key closes the spoiler again when a link leads from one ending mission to another.
  return (
    <GatedRecord
      key={mission.id}
      record={mission}
      settings={settings}
      title={mission.title}
      neutralTitle={nameMission(mission, settings, strings)}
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
  const lines = describeMission(mission, missionsById, settings, strings);
  return (
    <>
      <RecordActions>
        <MissionDoneField missionId={mission.id} />
        <BookmarkToggle kind="missions" id={mission.id} />
      </RecordActions>
      <FieldList items={lines.map((line) => ({ term: line.term, value: <MissionLineValue parts={line.parts} /> }))} />
      <RecordFacts
        factIds={mission.facts}
        facts={bundle.data.facts}
        patches={bundle.data.patches}
        sourcesFile={bundle.manifest.sources}
        settings={settings}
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
