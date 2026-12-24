import type { MainFile } from '../../../libs/bundle/bundleTypes';
import { isVehicleType } from '../../../libs/bundle/isVehicleType';
import { readPointTexts } from '../../../libs/bundle/readPointTexts';
import type { Strings } from '../../../libs/i18n/constants/strings';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { keepShown } from '../../../libs/spoilers/keepShown';
import { buildTextIndex, indexRecords } from '../../../libs/textSearch/indexRecords';

export type SearchIndex = ReturnType<typeof buildSearchIndex>;

// Holds only what the player may read, so a hidden record is never found. A fact that names a hidden trophy is found by
// the name, for a player who knows it, and its card stays closed in the results.
export function buildSearchIndex(data: MainFile, settings: AppSettings, strings: Strings) {
  const shownTopics = keepShown(data.topics, settings);
  const shownCollectibles = keepShown(data.collectibles, settings);
  const collectiblesById = new Map(shownCollectibles.map((record) => [record.id, record]));
  return buildTextIndex({
    guides: indexRecords(keepShown(data.guides, settings), (guide) => [
      guide.title,
      guide.reward?.text,
      guide.where?.text,
      ...guide.steps.map((step) => step.text),
    ]),
    topics: indexRecords(shownTopics, (topic) => [topic.title]),
    // A section has no spoiler level of its own, so it is found once its topic is open.
    sections: indexRecords(
      shownTopics.flatMap((topic) => (topic.sections ?? []).map((section) => ({ topic, section }))),
      ({ section }) => [section.title],
    ),
    missions: indexRecords(keepShown(data.missions, settings), (mission) => [mission.title, mission.giver]),
    places: indexRecords(keepShown(data.regions, settings), (region) => [region.title]),
    points: indexRecords(keepShown(data.locations, settings), (location) => readPointTexts(location, collectiblesById)),
    // A vehicle is also found by the kind its row shows.
    vehicles: indexRecords(keepShown(data.vehicles, settings), (vehicle) => [
      vehicle.title,
      isVehicleType(vehicle.type) ? strings.vehicleTypes[vehicle.type] : undefined,
    ]),
    collections: indexRecords(shownCollectibles, (collectible) => [collectible.title]),
    tips: indexRecords(keepShown(data.tips, settings), (tip) => [tip.text]),
    // A disputed fact shows every version on its card, so each version finds it.
    facts: indexRecords(keepShown(data.facts, settings), (fact) => [
      fact.text,
      ...fact.variants.map((variant) => variant.text),
    ]),
  });
}
