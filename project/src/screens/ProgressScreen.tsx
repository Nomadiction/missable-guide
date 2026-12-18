import { selectBookmarkedRecords } from '../libs/bookmarks/selectBookmarkedRecords';
import { useBookmarks } from '../libs/bookmarks/useBookmarks';
import { useMovedBookmarks } from '../libs/bookmarks/useMovedBookmarks';
import type { BundleManifest, MainFile } from '../libs/bundle/bundleTypes';
import { BundleView } from '../libs/bundle/BundleView';
import { useStrings } from '../libs/i18n/useStrings';
import { ErrorState } from '../libs/kit/ErrorState';
import { HintText } from '../libs/kit/HintText';
import { PairRow } from '../libs/kit/PairRow';
import { RowList } from '../libs/kit/RowList';
import { LinkRow } from '../libs/kit/LinkRow';
import { ScreenHero } from '../libs/kit/ScreenHero';
import { ScreenTitle } from '../libs/kit/ScreenTitle';
import { Section } from '../libs/kit/Section';
import { ScreenSkeleton } from '../libs/kit/ScreenSkeleton';
import { ProgressSaveNotice } from '../libs/progress/ProgressSaveNotice';
import { useMovedMarks } from '../libs/progress/useMovedMarks';
import { useProgress } from '../libs/progress/useProgress';
import { buildPath } from '../libs/routing/buildPath';
import { useChosenSettings } from '../libs/settings/useChosenSettings';
import { CollectionCard } from '../modules/progress/components/CollectionCard';
import { countTowardHundred } from '../modules/progress/helpers/countTowardHundred';
import { selectProgressCollections } from '../modules/progress/helpers/selectProgressCollections';

export function ProgressScreen() {
  const strings = useStrings();
  const settings = useChosenSettings();
  return (
    <>
      <ScreenHero>
        <ScreenTitle text={strings.progressTitle} />
      </ScreenHero>
      <HintText>{strings.progressHint}</HintText>
      <BundleView language={settings.language}>
        {({ data, manifest }) => <ProgressContent data={data} manifest={manifest} />}
      </BundleView>
    </>
  );
}

function ProgressContent({ data, manifest }: { data: MainFile; manifest: BundleManifest }) {
  const strings = useStrings();
  const settings = useChosenSettings();
  const progress = useProgress();
  useMovedMarks(manifest.replacements);
  useMovedBookmarks(manifest.replacements);
  if (progress.status === 'loading') {
    return <ScreenSkeleton label={strings.loadingProgress} />;
  }
  if (progress.status === 'failed') {
    return <ErrorState message={strings.progressReadFailed} retryLabel={strings.retry} onRetry={progress.retry} />;
  }
  const { categories, lockedCategories, closedSetIds } = selectProgressCollections(data, settings);
  const forHundred = categories.filter(({ category }) => category.required_for_100 !== undefined);
  return (
    <>
      <BookmarksLink data={data} />
      <ProgressSaveNotice />
      {forHundred.length > 0 && (
        <Section title={strings.hundredTitle}>
          <RowList label={strings.hundredTitle}>
            {forHundred.map(({ category, sets }) => (
              <PairRow
                key={category.id}
                start={category.title}
                end={strings.collectedOf(
                  countTowardHundred(category, sets, progress.counts),
                  category.required_for_100 ?? 0,
                )}
              />
            ))}
          </RowList>
        </Section>
      )}
      {categories.map(({ category, sets, pointCount }) => (
        <CollectionCard
          key={category.id}
          category={category}
          sets={sets}
          closedSetIds={closedSetIds}
          counts={progress.counts}
          pointCount={pointCount}
          onCount={progress.saveCount}
        />
      ))}
      {lockedCategories.map((category) => (
        <HintText key={category.id}>{strings.lockedCollection(category.chapter_min)}</HintText>
      ))}
    </>
  );
}

// Bookmarks sit next to progress: both are the player's own marks kept in Telegram.
function BookmarksLink({ data }: { data: MainFile }) {
  const strings = useStrings();
  const { status, bookmarks } = useBookmarks();
  // Only what the bookmarks screen lists, so the two numbers agree.
  const { missions, facts } = selectBookmarkedRecords(bookmarks, data);
  const count = missions.length + facts.length;
  return (
    <RowList label={strings.bookmarksTitle}>
      <LinkRow
        to={buildPath('bookmarks')}
        title={strings.bookmarksTitle}
        {...(status === 'ready' ? { meta: String(count) } : {})}
      />
    </RowList>
  );
}
