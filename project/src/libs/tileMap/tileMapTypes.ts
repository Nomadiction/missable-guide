import type { IconTileTone } from '../kit/constants/icons';

// A point drawn on the map, in game metres.
export interface TileMapPoint {
  id: string;
  x: number;
  y: number;
  tone: IconTileTone;
}

// What the Leaflet part needs; the figure around it adds a caption and an overlay.
export interface LeafletTileMapProps {
  points: TileMapPoint[];
  pickedId: string | null;
  onPick: (id: string) => void;
  // A tap on the map away from the points lets the picked one go.
  onClearPick: () => void;
  // Called once when the tiles cannot be loaded, so the screen can show the scheme instead.
  onFail: () => void;
}
