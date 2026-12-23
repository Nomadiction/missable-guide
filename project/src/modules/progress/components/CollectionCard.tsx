import type { Collectible } from '../../../libs/bundle/bundleTypes';
import { joinMenuPath } from '../../../libs/bundle/joinMenuPath';
import { useStrings } from '../../../libs/i18n/useStrings';
import { Badge } from '../../../libs/kit/Badge';
import { BadgeList } from '../../../libs/kit/BadgeList';
import { CountField } from '../../../libs/kit/CountField';
import { FieldList, type FieldListItem } from '../../../libs/kit/FieldList';
import { HintText } from '../../../libs/kit/HintText';
import { LinkRow } from '../../../libs/kit/LinkRow';
import { RowList } from '../../../libs/kit/RowList';
import { Section } from '../../../libs/kit/Section';
import type { CollectedCounts } from '../../../libs/progress/progressTypes';
import { buildPath } from '../../../libs/routing/buildPath';
import { SEARCH_PARAMS } from '../../../libs/routing/constants/routes';
import { tapFeedback } from '../../../libs/telegram/tapFeedback';
import { countFullSets } from '../helpers/countFullSets';
import { sumCollected } from '../helpers/sumCollected';

export interface CollectionCardProps {
  category: Collectible;
  // Every set of the category, the ones a spoiler hides included: the counts belong to them either way.
  sets: Collectible[];
  // The sets the player's chapter does not reach yet. Each keeps its place without its name.
  closedSetIds: ReadonlySet<string>;
  counts: CollectedCounts;
  // Points of this collection on the map. With none the link is left out.
  pointCount: number;
  onCount: (collectionId: string, count: number) => void;
}

// One category: how much is marked, where the game counts it, what it gives, and a counter per set or for the whole.
export function CollectionCard({ category, sets, closedSetIds, counts, pointCount, onCount }: CollectionCardProps) {
  const strings = useStrings();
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
    <Section title={category.title}>
      {category.missable && (
        <BadgeList label={strings.recordTags}>
          <Badge text={strings.missable} tone="warning" />
        </BadgeList>
      )}
      <FieldList items={items} />
      {pointCount > 0 && (
        <RowList label={strings.collectionOnMap(category.title)}>
          <LinkRow
            to={buildPath('map', {}, { [SEARCH_PARAMS.collection]: category.id })}
            title={strings.collectionOnMapLink}
            meta={strings.pointCount(pointCount)}
          />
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
    </Section>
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
      }}
    />
  );
}
