import { ICON_TILE_TONES, type IconName, type IconTileTone } from '../../../libs/kit/constants/icons';

// The layer choice that shows the points of every layer.
export const ALL_LAYERS = 'all';

export interface LayerLook {
  icon: IconName;
  tone: IconTileTone;
}

// Marker of each layer on the map. A layer with its own section takes that section's icon and colour, so a garage
// looks the same on the map and in the list of topics. Seven colours serve eight layers, so the two rarest,
// landmarks and stashes, share gray and differ by icon.
const LAYER_LOOKS: Partial<Record<string, LayerLook>> = {
  activity: { icon: 'activity', tone: 'orange' },
  collectible: { icon: 'collectible', tone: 'violet' },
  garage: { icon: 'garage', tone: ICON_TILE_TONES.garage },
  landmark: { icon: 'landmark', tone: 'gray' },
  safehouse: { icon: 'safehouse', tone: ICON_TILE_TONES.safehouse },
  shop: { icon: 'shop', tone: 'red' },
  stash: { icon: 'stash', tone: 'gray' },
  vehicle: { icon: 'vehicles', tone: ICON_TILE_TONES.vehicles },
};
// A layer a newer bundle adds, until this build learns its icon.
const UNKNOWN_LAYER_LOOK: LayerLook = { icon: 'map', tone: 'gray' };

export function getLayerLook(layer: string): LayerLook {
  return LAYER_LOOKS[layer] ?? UNKNOWN_LAYER_LOOK;
}
