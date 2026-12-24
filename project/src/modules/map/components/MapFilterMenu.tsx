import { useStrings } from '../../../libs/i18n/useStrings';
import { PopoverButton } from '../../../libs/kit/PopoverButton';
import { SwitchField } from '../../../libs/kit/SwitchField';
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
  return (
    <PopoverButton
      icon="filters"
      label={strings.mapFilters}
      dotLabel={strings.mapFiltersChanged}
      hasDot={onlyLeft || !onlyTakeable}
    >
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
    </PopoverButton>
  );
}
