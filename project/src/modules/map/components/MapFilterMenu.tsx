import { useId, useRef, useState } from 'react';

import { useStrings } from '../../../libs/i18n/useStrings';
import { IconButton } from '../../../libs/kit/IconButton';
import { SwitchField } from '../../../libs/kit/SwitchField';
import { useDismiss } from '../../../libs/kit/useDismiss';
import { FLAG_OFF, FLAG_ON, SEARCH_PARAMS } from '../../../libs/routing/constants/routes';
import { useSetSearchParam } from '../../../libs/routing/useSetSearchParam';
import type { MapFilters } from '../hooks/useMapFilters';
import type { ShownMapPoints } from '../hooks/useMapPoints';

export interface MapFilterMenuProps {
  filters: Pick<MapFilters, 'onlyLeft' | 'onlyTakeable'>;
  shown: Pick<ShownMapPoints, 'canHideVehicles' | 'doneCount' | 'totalCount'>;
}

// The filters set once and left alone, behind a button so that they do not cover the map.
export function MapFilterMenu({ filters: { onlyLeft, onlyTakeable }, shown }: MapFilterMenuProps) {
  const strings = useStrings();
  const setSearchParam = useSetSearchParam();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const close = () => {
    // The panel takes a focused switch with it, so focus goes back to the button that opened it.
    if (menuRef.current?.contains(document.activeElement)) {
      menuRef.current.querySelector('button')?.focus();
    }
    setIsOpen(false);
  };
  useDismiss(isOpen, menuRef, close);
  const isChanged = onlyLeft || !onlyTakeable;
  return (
    <div ref={menuRef} className="map-filter-menu">
      <IconButton
        label={isChanged ? strings.mapFiltersChanged : strings.mapFilters}
        icon="filters"
        expanded={isOpen}
        controls={isOpen ? panelId : undefined}
        hasDot={isChanged}
        onClick={() => setIsOpen(!isOpen)}
      />
      {isOpen && (
        <div className="map-filter-panel" id={panelId} role="group" aria-label={strings.mapFilters}>
          <SwitchField
            label={strings.hideDonePoints}
            hint={strings.hideDoneHint(shown.doneCount, shown.totalCount)}
            checked={onlyLeft}
            onChange={(on) => setSearchParam(SEARCH_PARAMS.onlyLeft, on ? FLAG_ON : null)}
          />
          {(shown.canHideVehicles || !onlyTakeable) && (
            <SwitchField
              label={strings.hideUntakeableVehicles}
              hint={strings.hideUntakeableHint}
              checked={onlyTakeable}
              onChange={(on) => setSearchParam(SEARCH_PARAMS.onlyTakeable, on ? null : FLAG_OFF)}
            />
          )}
        </div>
      )}
    </div>
  );
}
