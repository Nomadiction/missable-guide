import type { RouteName } from './routes';

// Screens a link t.me/<bot>?startapp=<kind>_<id> may open. Telegram allows only letters, digits, "_" and "-" in
// the parameter, so a path cannot travel as is. The kind names the screen, the rest is its id.
export const START_LINKS = {
  chapter: { route: 'chapter', param: 'chapterNumber' },
  mission: { route: 'mission', param: 'missionId' },
  guide: { route: 'guide', param: 'guideId' },
  topic: { route: 'topic', param: 'topicId' },
  group: { route: 'group', param: 'groupId' },
  vehicle: { route: 'vehicle', param: 'vehicleId' },
  place: { route: 'mapPlace', param: 'placeId' },
  map: { route: 'map' },
  progress: { route: 'progress' },
  controls: { route: 'controls' },
  cheats: { route: 'cheats' },
  endings: { route: 'endings' },
  patches: { route: 'patches' },
} as const satisfies Record<string, { route: RouteName; param?: string }>;

// Between the kind and the id. Ids are kebab-case, so the first one is always the split.
export const START_LINK_SEPARATOR = '_';
