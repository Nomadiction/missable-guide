import type { Location } from '../../../libs/bundle/bundleTypes';
import type { LegendEntry } from '../../../libs/kit/LegendList';
import { getLayerLook } from '../constants/mapLayers';

// One legend line per layer on the map, in the order the layers first appear.
export function selectLegend(drawn: Location[], nameLayer: (layer: string) => string): LegendEntry[] {
  const layers = [...new Set(drawn.map(({ layer }) => layer))];
  return layers.map((layer) => ({ ...getLayerLook(layer), label: nameLayer(layer) }));
}
