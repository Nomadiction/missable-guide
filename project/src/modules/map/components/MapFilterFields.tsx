import { useStrings } from '../../../libs/i18n/useStrings';
import { ChoiceGroup } from '../../../libs/kit/ChoiceGroup';
import { SEARCH_PARAMS } from '../../../libs/routing/constants/routes';
import { useSetSearchParam } from '../../../libs/routing/useSetSearchParam';
import { ALL_LAYERS, getLayerLook } from '../constants/mapLayers';
import type { MapFilters } from '../hooks/useMapFilters';
import type { ShownMapPoints } from '../hooks/useMapPoints';
import { MapFilterMenu } from './MapFilterMenu';

export interface MapFilterFieldsProps {
  filters: MapFilters;
  shown: ShownMapPoints;
}

// What the map shows: the layers as chips, which also say what the marker colours mean, and the rest behind a button.
export function MapFilterFields({ filters, shown }: MapFilterFieldsProps) {
  const strings = useStrings();
  const setSearchParam = useSetSearchParam();
  const { layers, layer } = filters;
  const { layerCounts } = shown;
  // A layer with nothing here is not offered. The chosen one stays, or nothing would say why the map is empty.
  const offered = layers.filter((name) => layerCounts.has(name) || name === layer);
  const countAll = [...layerCounts.values()].reduce((total, count) => total + count, 0);
  return (
    <>
      <MapFilterMenu filters={filters} shown={shown} />
      <ChoiceGroup
        legend={strings.mapLayerLegend}
        choices={[
          { value: ALL_LAYERS, label: strings.allLayers, count: countAll },
          ...offered.map((name) => ({
            value: name,
            label: strings.layerName(name),
            mark: getLayerLook(name),
            count: layerCounts.get(name) ?? 0,
          })),
        ]}
        value={layer}
        onChange={(next) => setSearchParam(SEARCH_PARAMS.layer, next === ALL_LAYERS ? null : next)}
        look="chips"
      />
    </>
  );
}
