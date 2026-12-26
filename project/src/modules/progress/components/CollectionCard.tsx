import type { Collectible, Guide } from '../../../libs/bundle/bundleTypes';
import { joinMenuPath } from '../../../libs/bundle/joinMenuPath';
import { useStrings } from '../../../libs/i18n/useStrings';
import { Badge } from '../../../libs/kit/Badge';
import { BadgeList } from '../../../libs/kit/BadgeList';
import { Button } from '../../../libs/kit/Button';
import { CountField } from '../../../libs/kit/CountField';
import { ExpandableCard } from '../../../libs/kit/ExpandableCard';
import { FieldList, type FieldListItem } from '../../../libs/kit/FieldList';
import { HintText } from '../../../libs/kit/HintText';
import { LinkRow } from '../../../libs/kit/LinkRow';
import { RowList } from '../../../libs/kit/RowList';
import { VisuallyHidden } from '../../../libs/kit/VisuallyHidden';
import type { CollectedCounts } from '../../../libs/progress/progressTypes';
import { buildPath } from '../../../libs/routing/buildPath';
import { FLAG_ON, SEARCH_PARAMS } from '../../../libs/routing/constants/routes';
import { tapFeedback } from '../../../libs/telegram/tapFeedback';
import { countFullSets } from '../helpers/countFullSets';
import { useProgress } from '../../../libs/progress/useProgress';
import { useUndo } from '../../../libs/undo/useUndo';
import { summarizeCollection } from '../helpers/summarizeCollection';
import { sumCollected } from '../helpers/sumCollected';

export interface CollectionCardProps {
  category: Collectible;
  // Every set of the category, the ones a spoiler hides included: the counts belong to them either way.
  sets: Collectible[];
  // The sets the player's chapter does not reach yet. Each keeps its place without its name.
  closedSetIds: ReadonlySet<string>;
  counts: CollectedCounts;
  // How to collect it, step by step. Without guides and points the links are left out.
  guides: Guide[];
  // Points of this collection on the map.
  pointCount: number;
  hasRoute: boolean;
  onCount: (collectionId: string, count: number) => void;
  isOpen: boolean;
  onToggle: () => void;
}

// One category as a line with its ring. Open, it tells where the game counts it and what it gives, and holds a counter
// per set or one for the whole.
export function CollectionCard({
  category,
  sets,
  closedSetIds,
  counts,
  guides,
  pointCount,
  hasRoute,
  onCount,
  isOpen,
  onToggle,
}: CollectionCardProps) {
  const strings = useStrings();
  const { offerUndo } = useUndo();
  const { undoCount } = useProgress();
  const summary = summarizeCollection({ category, sets }, counts);
  const count = counts[category.id] ?? 0;
  const markOne = () => {
    tapFeedback();
    onCount(category.id, count + 1);
    offerUndo({
      text: strings.countChanged(category.title, count + 1),
      undo: () => undoCount(category.id, count + 1, count),
    });
  };
  const collected = sumCollected(category, sets, counts);
  const items: FieldListItem[] = [];
  if (category.total !== undefined) {
    items.push({ term: strings.collectedTerm, value: strings.collectedOf(collected, category.total) });
  }
  if (category.required_sets !== undefined) {
    items.push({
      term: strings.fullSetsTerm,
      value: strings.collectedOf(countFullSets(sets, counts), sets.length),
    });
    items.push({ term: strings.neededFor100Term, value: strings.setCount(category.required_sets) });
  }
  if (category.required_for_100 !== undefined) {
    items.push({ term: strings.neededFor100Term, value: String(category.required_for_100) });
  }
  if (category.progress_path) {
    items.push({ term: strings.progressPathTerm, value: joinMenuPath(category.progress_path) });
  }
  if (category.reward) {
    items.push({ term: strings.rewardTerm, value: category.reward });
  }
  const counters = sets.length > 0 ? sets : [category];
  return (
    <ExpandableCard
      title={category.title}
      value={
        summary.unit === 'sets'
          ? strings.fullSetsOf(summary.have, summary.target)
          : strings.collectedOf(summary.have, summary.target)
      }
      share={summary.target > 0 ? summary.have / summary.target : 0}
      isOpen={isOpen}
      onToggle={onToggle}
      action={
        // Sets are counted apart, so only a collection without them can be raised from its line.
        sets.length === 0 &&
        category.total !== undefined && (
          <Button variant="secondary" disabled={count >= category.total} onClick={markOne}>
            +1 <VisuallyHidden>{strings.addOne(category.title)}</VisuallyHidden>
          </Button>
        )
      }
    >
      {category.missable && (
        <BadgeList label={strings.recordTags}>
          <Badge text={strings.missable} tone="warning" />
        </BadgeList>
      )}
      <FieldList items={items} />
      {(guides.length > 0 || pointCount > 0) && (
        <RowList label={strings.collectionHelp(category.title)}>
          {guides.map((guide) => (
            <LinkRow
              key={guide.id}
              to={buildPath('guide', { guideId: guide.id })}
              title={guide.title}
              meta={strings.guideStepCount(guide.steps.length)}
            />
          ))}
          {pointCount > 0 && (
            <LinkRow
              to={buildPath('map', {}, { [SEARCH_PARAMS.collection]: category.id })}
              title={strings.collectionOnMapLink}
              meta={strings.pointCount(pointCount)}
            />
          )}
          {hasRoute && (
            <LinkRow
              to={buildPath('map', {}, { [SEARCH_PARAMS.collection]: category.id, [SEARCH_PARAMS.route]: FLAG_ON })}
              title={strings.collectionRouteLink}
            />
          )}
        </RowList>
      )}
      {counters.map((counter) => (
        <SetCounter
          key={counter.id}
          counter={counter}
          label={sets.length > 0 ? counter.title : strings.collectedTerm}
          closed={closedSetIds.has(counter.id)}
          counts={counts}
          onCount={onCount}
        />
      ))}
    </ExpandableCard>
  );
}

interface SetCounterProps {
  counter: Collectible;
  label: string;
  closed: boolean;
  counts: CollectedCounts;
  onCount: (collectionId: string, count: number) => void;
}

// A closed set keeps its place without its name. A set without a size has nothing to count.
function SetCounter({ counter, label, closed, counts, onCount }: SetCounterProps) {
  const strings = useStrings();
  const { dismissUndo } = useUndo();
  if (closed) {
    return <HintText>{strings.lockedSet(counter.chapter_min)}</HintText>;
  }
  if (counter.total === undefined) {
    return null;
  }
  return (
    <CountField
      label={label}
      value={counts[counter.id] ?? 0}
      max={counter.total}
      addOneLabel={strings.addOne(counter.title)}
      rangeHint={strings.countRange(counter.total)}
      onChange={(value) => {
        tapFeedback();
        onCount(counter.id, value);
        // An undo offered before would put back the count from before this one.
        dismissUndo();
      }}
    />
  );
}
