import { ICON_TILE_TONES, type IconTileTone } from '../../../libs/kit/constants/icons';

// The layer choice that shows the points of every layer.
export const ALL_LAYERS = 'all';

// Colour of a layer's markers on the map; a layer a newer bundle adds is drawn gray. A layer with its own section
// icon takes that icon's colour, so a garage looks the same on the map and in the list of topics. Eight layers share
// seven colours, so the two rarest, landmarks and stashes, share gray.
const LAYER_TONES: Partial<Record<string, IconTileTone>> = {
  activity: 'orange',
  collectible: 'violet',
  garage: ICON_TILE_TONES.garage,
  landmark: 'gray',
  safehouse: ICON_TILE_TONES.safehouse,
  shop: 'red',
  stash: 'gray',
  vehicle: ICON_TILE_TONES.vehicles,
};

export function toneOfLayer(layer: string): IconTileTone {
  return LAYER_TONES[layer] ?? 'gray';
}
