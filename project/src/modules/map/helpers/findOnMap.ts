import type { Location, MainFile } from '../../../libs/bundle/bundleTypes';
import { readPointTexts } from '../../../libs/bundle/readPointTexts';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { keepShown } from '../../../libs/spoilers/keepShown';
import { buildTextIndex, indexRecords } from '../../../libs/textSearch/indexRecords';
import { findInIndex } from '../../../libs/textSearch/findInIndex';

export type MapIndex = ReturnType<typeof buildMapIndex>;

// Holds only what the player may read, since a hit alone would tell that a closed place exists.
export function buildMapIndex(data: MainFile, points: Location[], settings: AppSettings) {
  const collectiblesById = new Map(keepShown(data.collectibles, settings).map((record) => [record.id, record]));
  return buildTextIndex({
    places: indexRecords(keepShown(data.regions, settings), (region) => [region.title]),
    points: indexRecords(keepShown(points, settings), (location) => readPointTexts(location, collectiblesById)),
  });
}

// Full matches after which partial ones are left out: a full name typed on the map asks for that one spot.
const ENOUGH_RESULTS = 1;

// Places of every level and points that answer the query.
export function findOnMap(query: string, index: MapIndex) {
  return findInIndex(query, index, ENOUGH_RESULTS);
}
