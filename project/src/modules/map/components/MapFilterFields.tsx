import { useStrings } from '../../../libs/i18n/useStrings';
import { CheckboxField } from '../../../libs/kit/CheckboxField';
import { ChoiceGroup } from '../../../libs/kit/ChoiceGroup';
import { FLAG_ON, SEARCH_PARAMS } from '../../../libs/routing/constants/routes';
import { useSetSearchParam } from '../../../libs/routing/useSetSearchParam';
import { ALL_LAYERS } from '../constants/mapLayers';
import type { MapFilters } from '../hooks/useMapFilters';
import type { ShownMapPoints } from '../hooks/useMapPoints';

export interface MapFilterFieldsProps {
  filters: MapFilters;
  canHide: Pick<ShownMapPoints, 'canHideVehicles' | 'canHideDone'>;
  // Where nothing is ticked, the box that hides ticked points goes once it is off, and focus with it.
  onBoxGone: () => void;
}

export function MapFilterFields({ filters, canHide, onBoxGone }: MapFilterFieldsProps) {
  const strings = useStrings();
  const setSearchParam = useSetSearchParam();
  const { layers, layer, onlyTakeable, onlyLeft } = filters;
  const { canHideVehicles, canHideDone } = canHide;
  const changeOnlyLeft = (on: boolean) => {
    setSearchParam(SEARCH_PARAMS.onlyLeft, on ? FLAG_ON : null);
    if (!on && !canHideDone) {
      onBoxGone();
    }
  };
  return (
    <>
      <ChoiceGroup
        legend={strings.mapLayerLegend}
        choices={[ALL_LAYERS, ...layers].map((value) => ({
          value,
          label: value === ALL_LAYERS ? strings.allLayers : strings.layerName(value),
        }))}
        value={layer}
        onChange={(next) => setSearchParam(SEARCH_PARAMS.layer, next)}
        look="chips"
      />
      {canHideVehicles && (
        <CheckboxField
          label={strings.hideUntakeableVehicles}
          checked={onlyTakeable}
          onChange={(on) => setSearchParam(SEARCH_PARAMS.onlyTakeable, on ? FLAG_ON : null)}
        />
      )}
      {(canHideDone || onlyLeft) && (
        <CheckboxField label={strings.hideDonePoints} checked={onlyLeft} onChange={changeOnlyLeft} />
      )}
    </>
  );
}
