import { type RefObject, useRef } from 'react';

import { selectBookmarkedRecords } from '../libs/bookmarks/selectBookmarkedRecords';
import { useBookmarks } from '../libs/bookmarks/useBookmarks';
import { useMovedBookmarks } from '../libs/bookmarks/useMovedBookmarks';
import { BundleView, type ReadyBundle } from '../libs/bundle/BundleView';
import { mapPatchTitles } from '../libs/bundle/mapPatchTitles';
import { useStrings } from '../libs/i18n/useStrings';
import { Button } from '../libs/kit/Button';
import { HintText } from '../libs/kit/HintText';
import { ScreenTitle } from '../libs/kit/ScreenTitle';
import { Section } from '../libs/kit/Section';
import { ScreenSkeleton } from '../libs/kit/ScreenSkeleton';
import { useFocusOnRemoval } from '../libs/kit/useFocusOnRemoval';
import { useProgress } from '../libs/progress/useProgress';
import { useChosenSettings } from '../libs/settings/useChosenSettings';
import { FactList } from '../modules/facts/components/FactList';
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
  const { missions, facts, gone } = selectBookmarkedRecords(bookmarks.bookmarks, bundle.data);
  useFocusOnRemoval(missions.length + facts.length, titleRef);
  if (bookmarks.status === 'loading') {
    return <ScreenSkeleton label={strings.loadingProgress} />;
  }
  if (bookmarks.status === 'failed') {
    return null;
  }
  const goneCount = gone.missions.length + gone.facts.length;
  return (
    <>
      {missions.length === 0 && facts.length === 0 && <HintText>{strings.bookmarksEmpty}</HintText>}
      {missions.length > 0 && (
        <Section title={strings.bookmarksMissions}>
          <MissionList
            label={strings.bookmarksMissions}
            missions={missions}
            settings={settings}
            pointOfNoReturn={null}
            doneMissionIds={progress.doneMissions}
          />
        </Section>
      )}
      {facts.length > 0 && (
        <Section title={strings.bookmarksFacts}>
          <FactList
            facts={facts}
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
