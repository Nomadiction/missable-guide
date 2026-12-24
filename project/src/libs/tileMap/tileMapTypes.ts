import type { RefObject } from 'react';

import type { IconName, IconTileTone } from '../kit/constants/icons';

// A spot on the map in game metres.
export interface TileMapSpot {
  x: number;
  y: number;
}

// A point drawn on the map.
export interface TileMapPoint extends TileMapSpot {
  id: string;
  icon: IconName;
  tone: IconTileTone;
  // Drawn faded: the player has been there, and the points still to visit stand out.
  isDone: boolean;
}

// What the screen gives the map. The figure adds a caption and an overlay to it.
export interface TileMapBaseProps {
  points: TileMapPoint[];
  // Spots the first view frames when no point is drawn, such as the other layers of the same place.
  frame: TileMapSpot[];
  // A way drawn from spot to spot under the markers, such as a route. Fewer than two spots draw nothing.
  line?: TileMapSpot[];
  pickedIds: string[];
  // A tap on a marker gives its point, a tap on points no zoom can part gives them all.
  onPick: (ids: string[]) => void;
  // A tap on the map away from the points lets the picked ones go.
  onClearPick: () => void;
  // Called once when the tiles cannot be loaded, so the screen can show the scheme instead.
  onFail: () => void;
}

export interface LeafletTileMapProps extends TileMapBaseProps {
  // The cards laid over the bottom of the map, so a picked point is moved out from under them.
  overlayRef: RefObject<HTMLElement | null>;
}
