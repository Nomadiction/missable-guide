import { type RefObject, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useSearchParams } from 'react-router';

import { SEARCH_PARAMS } from '../../../libs/routing/constants/routes';
import type { DrawnLocation } from '../../../libs/spoilers/selectDrawnLocations';
import { showMapPane } from '../helpers/showMapPane';

export interface PickedPoints {
  pickedIds: string[];
  picked: DrawnLocation[];
  pick: (ids: string[]) => void;
  // For a pick made off the map: the pressed control may go with the old card, so focus moves to the new one.
  pickAndFocus: (id: string) => void;
  // The panel with the cards of the picked points.
  panelRef: RefObject<HTMLElement | null>;
}

// The points whose cards lie over the map. A link to one point opens its card.
export function usePickedPoints(
  drawn: DrawnLocation[],
  // What takes the place of a lone picked point once it leaves the map, for a route that leads on.
  findFollowing: (goneId: string) => string | undefined,
): PickedPoints {
  const [searchParams] = useSearchParams();
  const [pickedIds, setPickedIds] = useState(() => searchParams.getAll(SEARCH_PARAMS.point));
  const panelRef = useRef<HTMLElement>(null);
  const drawnIds = new Set(drawn.map(({ id }) => id));
  // A point a filter hides is let go, so its card does not come back on its own with the filter off.
  const goneId = pickedIds.find((id) => !drawnIds.has(id));
  if (goneId !== undefined) {
    const followingId = pickedIds.length === 1 ? findFollowing(goneId) : undefined;
    setPickedIds(followingId === undefined ? pickedIds.filter((id) => drawnIds.has(id)) : [followingId]);
  }
  const pickAndFocus = (id: string) => {
    // Drawn at once, since the panel has to be there to take focus.
    flushSync(() => setPickedIds([id]));
    panelRef.current?.focus({ preventScroll: true });
    // The pick may come from the lists, which lie over the map by then.
    showMapPane();
  };
  return {
    pickedIds,
    picked: drawn.filter(({ id }) => pickedIds.includes(id)),
    pick: setPickedIds,
    pickAndFocus,
    panelRef,
  };
}
