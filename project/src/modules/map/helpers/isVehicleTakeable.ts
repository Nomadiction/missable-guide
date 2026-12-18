import type { Chapter, Vehicle } from '../../../libs/bundle/bundleTypes';
import { STORY_DONE } from '../../../libs/settings/constants/storyDone';
import type { PlayerChapter } from '../../../libs/settings/settingsTypes';

// Whether the player can take the vehicle in the chapter they are in. After the story every chapter is behind, so
// a vehicle with a last chapter is gone. A window naming a chapter the bundle lacks does not narrow it.
export function isVehicleTakeable(
  vehicle: Vehicle,
  chaptersById: Map<string, Chapter>,
  chapter: PlayerChapter,
): boolean {
  const current = chapter === STORY_DONE ? Number.POSITIVE_INFINITY : chapter;
  const from = chaptersById.get(vehicle.available_from ?? '');
  const until = chaptersById.get(vehicle.available_until ?? '');
  return (!from || from.number <= current) && (!until || until.number >= current);
}
