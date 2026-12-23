import type { ReactNode, RefObject } from 'react';

import { useStrings } from '../../../libs/i18n/useStrings';
import { Button } from '../../../libs/kit/Button';
import { ScreenTitle } from '../../../libs/kit/ScreenTitle';
import './map.css';

export interface MapStageProps {
  // The map of the whole state fills the screen. A place has a picture above its map.
  covers: 'screen' | 'width';
  // The player is looking for something by name, so the map makes room for what was found.
  isSearching: boolean;
  // The search and filters, which float over the map.
  controls: ReactNode;
  // The lists under the map, where the button over it leads.
  listsRef: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}

// The map with its controls over it. Without the map's tiles the same controls stand above the scheme.
export function MapStage({ covers, isSearching, controls, listsRef, children }: MapStageProps) {
  const strings = useStrings();
  return (
    <div className="app-layout-stage map-stage" data-covers={covers} data-searching={isSearching ? '' : undefined}>
      <div className="map-top">
        {covers === 'screen' && (
          <div className="map-title">
            <ScreenTitle text={strings.mapTitle} />
          </div>
        )}
        {controls}
      </div>
      <div className="map-list-jump">
        <Button variant="secondary" onClick={() => listsRef.current?.focus()}>
          {strings.mapOpenList}
        </Button>
      </div>
      {children}
    </div>
  );
}
