import type { TileMapPoint } from '../../../libs/tileMap/tileMapTypes';
import { getLayerLook } from '../constants/mapLayers';
import type { DrawnLocation } from '../../../libs/spoilers/selectDrawnLocations';

export function toMapPoint({ id, x, y, layer }: DrawnLocation, doneIds: ReadonlySet<string>): TileMapPoint {
  return { id, x, y, isDone: doneIds.has(id), ...getLayerLook(layer) };
}
