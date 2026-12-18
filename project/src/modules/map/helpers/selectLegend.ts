import type { Location } from '../../../libs/bundle/bundleTypes';
import type { LegendEntry } from '../../../libs/kit/LegendList';
import { toneOfLayer } from '../constants/mapLayers';

// One legend line per colour on the map, in the order the layers first appear. Layers that share a colour share the
// line, so a dot never has two lines that claim it.
export function selectLegend(drawn: Location[], nameLayer: (layer: string) => string): LegendEntry[] {
  const layersByTone = new Map<LegendEntry['tone'], string[]>();
  for (const { layer } of drawn) {
    const tone = toneOfLayer(layer);
    const layers = layersByTone.get(tone) ?? [];
    if (!layers.includes(layer)) {
      layers.push(layer);
    }
    layersByTone.set(tone, layers);
  }
  return [...layersByTone].map(([tone, layers]) => ({ tone, label: layers.map(nameLayer).join(', ') }));
}
