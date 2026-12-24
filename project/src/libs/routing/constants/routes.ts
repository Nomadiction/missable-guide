// Every address of the app. Screens are mounted on these and links are built from them by buildPath.
export const ROUTES = {
  home: '/',
  chapter: '/chapter/:chapterNumber',
  mission: '/mission/:missionId',
  guide: '/guide/:guideId',
  reference: '/reference',
  controls: '/controls',
  gameSettings: '/game-settings',
  cheats: '/cheats',
  vehicles: '/vehicles',
  vehicle: '/vehicle/:vehicleId',
  endings: '/endings',
  trophies: '/trophies',
  map: '/map',
  mapPlace: '/map/:placeId',
  progress: '/progress',
  plan: '/plan',
  bookmarks: '/bookmarks',
  sources: '/settings/sources',
  patches: '/settings/patches',
  about: '/settings/about',
  group: '/group/:groupId',
  topic: '/topic/:topicId',
  search: '/search',
  settings: '/settings',
  welcome: '/welcome',
  kit: '/kit',
} as const;

export type RouteName = keyof typeof ROUTES;

// Query parameters the address owns, so a reload lands on the same filtered list.
export const SEARCH_PARAMS = {
  query: 'q',
  onlyMissable: 'missable',
  onlyMyChapter: 'mine',
  scheme: 'scheme',
  layer: 'layer',
  collection: 'collection',
  route: 'route',
  onlyTakeable: 'takeable',
  onlyLeft: 'left',
  section: 'section',
  point: 'point',
  allMissions: 'missions',
  openCollection: 'open',
} as const;

// Value of a filter parameter that is on. An off filter leaves the address.
export const FLAG_ON = '1';
// Value of a filter that is on by default and was turned off. On, it leaves the address.
export const FLAG_OFF = '0';
