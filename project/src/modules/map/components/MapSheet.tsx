import { type ReactNode, type RefObject, useRef } from 'react';

import { useStrings } from '../../../libs/i18n/useStrings';
import { IconButton } from '../../../libs/kit/IconButton';
import { prefersReducedMotion } from '../../../libs/kit/prefersReducedMotion';
import { useSheetPlace } from '../hooks/useSheetPlace';
import { showMapPane } from '../helpers/showMapPane';

export interface MapSheetProps {
  title: string;
  // How many points the lists hold, in words.
  summary: string;
  // The lists, which take focus once the sheet is up.
  listsRef: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}

// The lists of the map on a sheet that looks out from under it. The page scrolls the sheet over the map and the map
// stays where it was, so the way back leads to the same view of it.
export function MapSheet({ title, summary, listsRef, children }: MapSheetProps) {
  const strings = useStrings();
  const sheetRef = useRef<HTMLDivElement>(null);
  const place = useSheetPlace(sheetRef);
  const isLow = place === 'low';
  const showLists = () => {
    sheetRef.current?.scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    listsRef.current?.focus({ preventScroll: true });
  };
  return (
    <div className="map-sheet" data-place={place} ref={sheetRef}>
      <div className="map-sheet-head">
        <p className="map-sheet-title">
          {title} <span className="map-sheet-summary">{summary}</span>
        </p>
        <IconButton
          label={isLow ? strings.mapOpenList : strings.mapCloseList}
          icon={isLow ? 'progress' : 'map'}
          onClick={isLow ? showLists : showMapPane}
        />
      </div>
      <div className="map-lists" ref={listsRef} tabIndex={-1}>
        {children}
      </div>
    </div>
  );
}
