import { type RefObject, useRef } from 'react';

import { selectBookmarkedRecords } from '../libs/bookmarks/selectBookmarkedRecords';
import { useBookmarks } from '../libs/bookmarks/useBookmarks';
import { useMovedBookmarks } from '../libs/bookmarks/useMovedBookmarks';
import type { GuideMark } from '../libs/bundle/bundleTypes';
import { BundleView, type ReadyBundle } from '../libs/bundle/BundleView';
import { mapPatchTitles } from '../libs/bundle/mapPatchTitles';
import { useStrings } from '../libs/i18n/useStrings';
import { Button } from '../libs/kit/Button';
import { EmptyState } from '../libs/kit/EmptyState';
import { HintText } from '../libs/kit/HintText';
import { MoreLink } from '../libs/kit/MoreLink';
import { ScreenTitle } from '../libs/kit/ScreenTitle';
import { Section } from '../libs/kit/Section';
import { ScreenSkeleton } from '../libs/kit/ScreenSkeleton';
import { useFocusOnRemoval } from '../libs/kit/useFocusOnRemoval';
import { GUIDE_MARK_RECORDS } from '../libs/progress/constants/guideMarkRecords';
import { useProgress } from '../libs/progress/useProgress';
import { buildPath } from '../libs/routing/buildPath';
import { useChosenSettings } from '../libs/settings/useChosenSettings';
import { keepShown } from '../libs/spoilers/keepShown';
import { FactList } from '../modules/facts/components/FactList';
import { GuideSection } from '../modules/guides/components/GuideSection';
import { MissionList } from '../modules/missions/components/MissionList';

export function BookmarksScreen() {
  const strings = useStrings();
  const settings = useChosenSettings();
  const titleRef = useRef<HTMLHeadingElement>(null);
  return (
    <>
      <ScreenTitle text={strings.bookmarksTitle} ref={titleRef} />
      <HintText>{strings.bookmarksHint}</HintText>
      <BundleView language={settings.language}>
        {(bundle) => <BookmarksContent bundle={bundle} titleRef={titleRef} />}
      </BundleView>
    </>
  );
}

// Bookmarked missions and facts in the order they were added, under the same spoiler rule as everywhere else. A
// failed read or save is shown by the notice above every screen (SettingsGate).
function BookmarksContent({
  bundle,
  titleRef,
}: {
  bundle: ReadyBundle;
  titleRef: RefObject<HTMLHeadingElement | null>;
}) {
  const strings = useStrings();
  const settings = useChosenSettings();
  const bookmarks = useBookmarks();
  const progress = useProgress();
  useMovedBookmarks(bundle.manifest.replacements);
  const marked = selectBookmarkedRecords(bookmarks.bookmarks, bundle.data);
  const { missions, facts, gone } = marked;
  useFocusOnRemoval(missions.length + facts.length, titleRef);
  // A bookmark of a record that a guide stands for shows the guide, since the player saved the thing to do.
  const guides = keepShown(bundle.data.guides, settings).filter(({ mark }) =>
    marked[GUIDE_MARK_RECORDS[mark.kind]].some(({ id }) => id === mark.id),
  );
  const isGuided = (kind: GuideMark['kind'], id: string) =>
    guides.some(({ mark }) => mark.kind === kind && mark.id === id);
  const plainMissions = missions.filter(({ id }) => !isGuided('mission', id));
  const plainFacts = facts.filter(({ id }) => !isGuided('fact', id));
  if (bookmarks.status === 'loading') {
    return <ScreenSkeleton label={strings.loadingProgress} />;
  }
  if (bookmarks.status === 'failed') {
    return null;
  }
  const goneCount = gone.missions.length + gone.facts.length;
  return (
    <>
      {missions.length === 0 && facts.length === 0 && (
        <EmptyState
          icon="bookmark"
          title={strings.bookmarksEmpty}
          hint={strings.bookmarksEmptyHint}
          action={<MoreLink to={buildPath('reference')}>{strings.bookmarksEmptyLink}</MoreLink>}
        />
      )}
      <GuideSection bundle={bundle} guides={guides} />
      {plainMissions.length > 0 && (
        <Section title={strings.bookmarksMissions}>
          <MissionList
            label={strings.bookmarksMissions}
            missions={plainMissions}
            settings={settings}
            pointOfNoReturn={null}
            doneMissionIds={progress.doneMissions}
          />
        </Section>
      )}
      {plainFacts.length > 0 && (
        <Section title={strings.bookmarksFacts}>
          <FactList
            facts={plainFacts}
            guides={bundle.data.guides}
            settings={settings}
            patchTitles={mapPatchTitles(bundle.data.patches)}
            sourcesFile={bundle.manifest.sources}
          />
        </Section>
      )}
      {/* Gone ids still take room in the one CloudStorage value, and they have no card with a button of its own. */}
      {goneCount > 0 && (
        <>
          <HintText>{strings.bookmarksGone(goneCount)}</HintText>
          <Button variant="secondary" onClick={() => bookmarks.forgetBookmarks(gone)}>
            {strings.forgetGoneBookmarks}
          </Button>
        </>
      )}
    </>
  );
}
