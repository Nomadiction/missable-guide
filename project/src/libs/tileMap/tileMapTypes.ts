import type { IconTileTone } from '../kit/constants/icons';

// A spot on the map in game metres.
export interface TileMapSpot {
  x: number;
  y: number;
}

// A point drawn on the map.
export interface TileMapPoint extends TileMapSpot {
  id: string;
  tone: IconTileTone;
}

// What the Leaflet part needs; the figure around it adds a caption and an overlay.
export interface LeafletTileMapProps {
  points: TileMapPoint[];
  // Spots the first view frames when no point is drawn, such as the other layers of the same place.
  frame: TileMapSpot[];
  pickedId: string | null;
  onPick: (id: string) => void;
  // A tap on the map away from the points lets the picked one go.
  onClearPick: () => void;
  // Called once when the tiles cannot be loaded, so the screen can show the scheme instead.
  onFail: () => void;
}
