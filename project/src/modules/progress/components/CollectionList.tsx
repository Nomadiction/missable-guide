import { useSearchParams } from 'react-router';

import { CardList } from '../../../libs/kit/CardList';
import { useProgress } from '../../../libs/progress/useProgress';
import { SEARCH_PARAMS } from '../../../libs/routing/constants/routes';
import { useSetSearchParam } from '../../../libs/routing/useSetSearchParam';
import type { ProgressCategory } from '../helpers/selectProgressCollections';
import { CollectionCard } from './CollectionCard';

export interface CollectionListProps {
  label: string;
  categories: ProgressCategory[];
  closedSetIds: ReadonlySet<string>;
}

// The collections as lines, one of them open. The address names it, so the way back from the map and a link from the
// search land on the same one.
export function CollectionList({ label, categories, closedSetIds }: CollectionListProps) {
  const { counts, saveCount } = useProgress();
  const [searchParams] = useSearchParams();
  const setSearchParam = useSetSearchParam();
  const openId = searchParams.get(SEARCH_PARAMS.openCollection);
  return (
    <CardList label={label}>
      {categories.map(({ category, sets, guides, pointCount, hasRoute }) => {
        const isOpen = category.id === openId;
        return (
          <CollectionCard
            key={category.id}
            category={category}
            sets={sets}
            guides={guides}
            closedSetIds={closedSetIds}
            counts={counts}
            pointCount={pointCount}
            hasRoute={hasRoute}
            onCount={saveCount}
            isOpen={isOpen}
            onToggle={() => setSearchParam(SEARCH_PARAMS.openCollection, isOpen ? null : category.id)}
          />
        );
      })}
    </CardList>
  );
}
