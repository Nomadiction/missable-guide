import type {
  Collectible,
  Fact,
  Location,
  MainFile,
  Mission,
  Region,
  Tip,
  Topic,
  TopicSection,
  Vehicle,
} from '../../../libs/bundle/bundleTypes';
import { isVehicleType } from '../../../libs/bundle/isVehicleType';
import type { Strings } from '../../../libs/i18n/constants/strings';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { classifyFactVisibility, type SpoilerFields } from '../../../libs/spoilers/classifyFactVisibility';
import { MIN_QUERY_LENGTH } from '../constants/search';

export interface FoundSection {
  topic: Topic;
  section: TopicSection;
}

export interface SearchResults {
  topics: Topic[];
  sections: FoundSection[];
  missions: Mission[];
  places: Region[];
  points: Location[];
  vehicles: Vehicle[];
  collections: Collectible[];
  tips: Tip[];
  facts: Fact[];
}

const NO_RESULTS: SearchResults = {
  topics: [],
  sections: [],
  missions: [],
  places: [],
  points: [],
  vehicles: [],
  collections: [],
  tips: [],
  facts: [],
};

// Records come from the query cache and stay the same objects between key presses, so each one's texts are lowered
// once instead of the whole bundle on every key. Each language has its own records, and so its own
// strings for the vehicle kinds.
const normalizedTexts = new WeakMap<object, string[]>();

// A plain scan, as docs/design/03-bundle.md "Поиск" explains. Each record is judged by its own spoiler level.
export function searchGuide(query: string, data: MainFile, settings: AppSettings, strings: Strings): SearchResults {
  const needle = normalizeForSearch(query.trim());
  if (needle.length < MIN_QUERY_LENGTH) {
    return NO_RESULTS;
  }
  const isShown = (record: SpoilerFields) => classifyFactVisibility(record, settings) === 'shown';
  const hasNeedle = <T extends object>(record: T, readTexts: (record: T) => (string | undefined)[]) =>
    readNormalizedTexts(record, readTexts).some((text) => text.includes(needle));
  const findMatching = <T extends SpoilerFields>(records: T[], readTexts: (record: T) => (string | undefined)[]): T[] =>
    records.filter((record) => isShown(record) && hasNeedle(record, readTexts));
  return {
    topics: findMatching(data.topics, (topic) => [topic.title]),
    // A section has no spoiler level of its own, so it is found once its topic is open.
    sections: data.topics
      .filter(isShown)
      .flatMap((topic) =>
        (topic.sections ?? [])
          .filter((section) => hasNeedle(section, ({ title }) => [title]))
          .map((section) => ({ topic, section })),
      ),
    missions: findMatching(data.missions, (mission) => [mission.title, mission.giver]),
    places: findMatching(data.regions, (region) => [region.title]),
    // A point is also found by the words that lead to it on the spot.
    points: findMatching(data.locations, (location) => [location.title, location.landmark_hint]),
    // A vehicle is also found by the kind its row shows.
    vehicles: findMatching(data.vehicles, (vehicle) => [
      vehicle.title,
      isVehicleType(vehicle.type) ? strings.vehicleTypes[vehicle.type] : undefined,
    ]),
    collections: findMatching(data.collectibles, (collectible) => [collectible.title]),
    tips: findMatching(data.tips, (tip) => [tip.text]),
    // A disputed fact shows every version on its card, so each version finds it.
    facts: findMatching(data.facts, (fact) => [fact.text, ...fact.variants.map((variant) => variant.text)]),
  };
}

function readNormalizedTexts<T extends object>(record: T, readTexts: (record: T) => (string | undefined)[]): string[] {
  const kept = normalizedTexts.get(record);
  if (kept) {
    return kept;
  }
  const texts = readTexts(record)
    .filter((text) => text !== undefined)
    .map(normalizeForSearch);
  normalizedTexts.set(record, texts);
  return texts;
}

// Russian texts mix "ё" and "е" freely, and players type "е".
function normalizeForSearch(text: string): string {
  return text.toLowerCase().replaceAll('ё', 'е');
}
