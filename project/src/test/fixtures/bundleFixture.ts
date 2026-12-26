import type {
  BundleManifest,
  Cheat,
  Collectible,
  ControlBinding,
  Fact,
  GameSetting,
  Guide,
  Location,
  MainFile,
  Mission,
  Region,
  SourcesFile,
  Vehicle,
} from '../../libs/bundle/bundleTypes';

export const MAIN_FILE_RU = 'data.ru.000000000001.json';
export const MAIN_FILE_EN = 'data.en.000000000002.json';
export const SOURCES_FILE = 'sources.000000000003.json';
export const MAP_STATE_FILE = 'map.ru.state.000000000004.svg';
export const MAP_STATE_FILE_EN = 'map.en.state.000000000005.svg';
// The state grid in the shape the bundle builds: one plate per place, named by `data-place`.
export const MAP_STATE_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 80"><g class="place" data-place="east"><rect x="0" y="0" width="90" height="60"/><text>East County</text></g></svg>';

export const PATCH_NOTES_URL = 'https://support.rockstargames.test/title-update-930-087-001';

export const MANIFEST: BundleManifest = {
  version: 'fixture',
  built_at: '2026-12-11T00:00:00+00:00',
  patch: { id: 'p1', name: '930.087.001', released_at: '2026-12-08', notes_url: PATCH_NOTES_URL },
  files: { ru: MAIN_FILE_RU, en: MAIN_FILE_EN },
  sources: SOURCES_FILE,
  maps: { ru: { state: MAP_STATE_FILE }, en: { state: MAP_STATE_FILE_EN } },
  map_heights: { state: 80 },
  replacements: [],
  attribution: 'gtadb.org and all contributors, CC BY 4.0',
};

function buildFact(id: string, text: string, change: Partial<Fact> = {}): Fact {
  return {
    id,
    topic: 'money-ch2',
    text,
    status: 'verified',
    confidence: 'medium',
    spoiler: 1,
    chapter_min: 1,
    from_chapter: 1,
    missable: false,
    checked_at: '2026-12-10',
    patch: 'p1',
    sources: ['guide'],
    variants: [],
    ...change,
  };
}

// A guide of the chapter 2 plan. A test hands it to the fake server, since most screens are checked without guides.
export function buildGuide(change: Partial<Guide> = {}): Guide {
  return {
    id: 'grab-shotgun',
    topic: 'chapter-2-plan',
    title: 'Заберите дробовик',
    spoiler: 2,
    chapter_min: 2,
    reward: { text: 'Дробовик', facts: ['ch2-gone'] },
    why: { text: 'Он бесплатный, а в магазине стоит денег.', facts: ['ch2-gone'] },
    // Numbered out of order, as after a step was added to a released guide.
    steps: [
      { n: 1, text: 'Поднимитесь в номер.', facts: ['ch2-gone'] },
      { n: 3, text: 'Откройте шкаф.', facts: ['ch2-gone'] },
      { n: 2, text: 'Заберите дробовик.', facts: ['ch2-gone'] },
    ],
    where: { text: 'Номер у пирса.', facts: ['ch2-gone'], location: 'pier-card' },
    when: { text: 'До последней миссии главы.', facts: ['ch2-gone'], before: 'finale-2' },
    mark: { kind: 'fact', id: 'ch2-gone' },
    covers: { facts: ['ch2-gone'], missions: [] },
    facts: ['ch2-gone'],
    disputed: false,
    ...change,
  };
}

export const MAIN_FILE: MainFile = {
  lang: 'ru',
  guides: [],
  groups: ['story', 'money', 'controls'],
  patches: [
    { id: 'p0', name: 'PS5 01.002.002', released_at: '2026-11-30', notes_url: null },
    { id: 'p1', name: '930.087.001', released_at: '2026-12-08', notes_url: PATCH_NOTES_URL },
  ],
  topics: [
    {
      id: 'money-ch2',
      title: 'Деньги во второй главе',
      group: 'money',
      spoiler: 1,
      chapter_min: 1,
      facts: ['safe-buy', 'lost-car', 'heist-cut', 'late-twist'],
    },
    {
      id: 'chapter-2-plan',
      title: 'Глава 2: что не пропустить',
      group: 'story',
      spoiler: 2,
      chapter_min: 2,
      facts: ['ch2-fact', 'ch2-gone', 'ch2-job-gone', 'ch2-gone-ending'],
      chapter: 'chapter-2',
    },
    {
      id: 'chapter-2-fate',
      title: 'Кто выживет в конце',
      group: 'story',
      spoiler: 3,
      chapter_min: 2,
      facts: [],
      chapter: 'chapter-2',
    },
    {
      id: 'pad-and-codes',
      title: 'Кнопки и коды',
      group: 'controls',
      spoiler: 0,
      chapter_min: 0,
      facts: ['cheats-entry-method', 'cheats-toggle-off'],
      sections: [
        { id: 'turn-off', title: 'Как выключить', facts: ['cheats-toggle-off'] },
        { id: 'enter', title: 'Как ввести', facts: ['cheats-entry-method'] },
      ],
    },
    { id: 'postgame-money', title: 'Деньги после сюжета', group: 'money', spoiler: 1, chapter_min: 1, facts: [] },
    {
      id: 'late-money',
      title: 'Деньги третьей главы',
      group: 'money',
      spoiler: 2,
      chapter_min: 3,
      facts: ['late-pay', 'late-bonus'],
      sections: [{ id: 'first-pay', title: 'Первая выплата', facts: ['late-pay', 'late-bonus'] }],
    },
    { id: 'wanted-police', title: 'Розыск', group: 'systems', spoiler: 1, chapter_min: 1, facts: [] },
    // Two starter topics of the empty search, this one closed before chapter 1.
    { id: 'vehicles', title: 'Транспорт', group: 'vehicles', spoiler: 2, chapter_min: 1, facts: [] },
    { id: 'finale', title: 'Финал', group: 'story', spoiler: 3, chapter_min: 5, facts: ['ending-fate'] },
  ],
  facts: [
    buildFact('safe-buy', 'Квартиру лучше купить до третьей главы.', { from_chapter: 2 }),
    buildFact('lost-car', 'Машина из миссии пропадает после главы.', { missable: true, from_chapter: 2 }),
    buildFact('heist-cut', 'Доля в ограблении зависит от команды.', {
      status: 'disputed',
      variants: [{ text: 'Доля фиксированная.', sources: ['forum'] }],
    }),
    // The badge chapter is lower than the spoiler chapter, as when a linked mission starts a chapter earlier.
    buildFact('late-twist', 'Сюжетный поворот третьей главы.', { spoiler: 2, chapter_min: 3, from_chapter: 2 }),
    // A closed topic whose facts open at different chapters.
    buildFact('late-pay', 'Деньги третьей главы приходят позже.', {
      topic: 'late-money',
      spoiler: 2,
      chapter_min: 3,
      from_chapter: 3,
    }),
    buildFact('late-bonus', 'Премия четвёртой главы.', {
      topic: 'late-money',
      spoiler: 2,
      chapter_min: 4,
      from_chapter: 4,
    }),
    buildFact('ch2-fact', 'Кирк звонит только во второй главе.', {
      topic: 'chapter-2-plan',
      spoiler: 2,
      chapter_min: 2,
      from_chapter: 2,
    }),
    buildFact('ch2-gone', 'Дробовик в номере надо забрать до конца главы.', {
      topic: 'chapter-2-plan',
      spoiler: 2,
      chapter_min: 2,
      from_chapter: 2,
      missable: true,
    }),
    // Missable because the missable side job cites it, so the chapter screen shows it with that mission only.
    buildFact('ch2-job-gone', 'Подработку Кирка закрывает конец главы.', {
      topic: 'chapter-2-plan',
      spoiler: 2,
      chapter_min: 2,
      from_chapter: 2,
      missable: true,
    }),
    buildFact('ch2-gone-ending', 'Кирка не спасти, если не успеть до конца главы.', {
      topic: 'chapter-2-plan',
      spoiler: 3,
      chapter_min: 2,
      from_chapter: 2,
      missable: true,
    }),
    buildFact('cheats-entry-method', 'Код вводится на крестовине с телефоном в руке.', {
      topic: 'pad-and-codes',
      spoiler: 0,
      chapter_min: 0,
    }),
    buildFact('cheats-toggle-off', 'Повторный ввод кода выключает его.', {
      topic: 'pad-and-codes',
      spoiler: 0,
      chapter_min: 0,
    }),
    buildFact('ending-fate', 'Судьба героя в финале.', { topic: 'finale', spoiler: 3, chapter_min: 5 }),
    buildFact('ending-good-cash', 'Для хорошей концовки нужен миллион.', {
      topic: 'finale',
      spoiler: 3,
      chapter_min: 5,
    }),
  ],
  // Tips of the chapter topic in shuffled priority, two more than the chapter screen shows, and one of another topic
  // that would come first if the topic were not checked.
  tips: [
    ...[4, 1, 6, 2, 7, 3, 5].map((priority) => ({
      id: `tip-${priority}`,
      topic: 'chapter-2-plan',
      text: `Совет номер ${priority}.`,
      priority,
      spoiler: 2 as const,
      chapter_min: 2,
      facts: ['ch2-fact'],
      disputed: false,
    })),
    {
      id: 'tip-money',
      topic: 'money-ch2',
      text: 'Совет другой темы.',
      priority: 0,
      spoiler: 1,
      chapter_min: 1,
      facts: [],
      disputed: false,
    },
    // Would come first, yet it tells an ending.
    {
      id: 'tip-ending',
      topic: 'chapter-2-fate',
      text: 'Кирк погибнет.',
      priority: 0,
      spoiler: 3,
      chapter_min: 2,
      facts: [],
      disputed: false,
    },
  ],
  // Chapter 4 is an ending chapter: its title would spoil the story's end.
  controls: [
    buildBinding('jump', 'on_foot', 'Прыжок', 'cross'),
    buildBinding('aim', 'aiming', 'Прицел', 'hold:L2'),
    buildBinding('focus', 'general', 'Focus', 'L3+R3'),
    buildBinding('exit-running', 'vehicle', 'Выйти, не глуша мотор', 'double:triangle', { disputed: true }),
    buildBinding('paddle', 'general', 'Новая кнопка', 'paddle'),
    buildBinding('hover', 'jetpack', 'Зависнуть', 'cross'),
    buildBinding('classic-run', 'on_foot', 'Бег', 'cross', { scheme: 'classic' }),
  ],
  settings: [
    buildSetting('scheme', ['Settings', 'Control Scheme'], { audience: 'classic_gta_player' }),
    buildSetting('blur', ['Display', 'Motion Blur Strength'], { disputed: true }),
    // A switch whose default we keep: no recommendation and no reason, as for most real settings.
    buildSetting('limiter', ['Gameplay', 'Adaptive Speed Limiter'], {
      default: true,
      recommended: undefined,
      reason: undefined,
    }),
    buildSetting('inverted', ['Controller', 'Aircraft Movement'], { default: true, recommended: false }),
  ],
  cheats: [
    buildCheat('money', ['up', 'right', 'down', 'left'], 'Деньги', 'Сразу даёт $250000.'),
    buildCheat('tank', ['left', 'up', 'circle'], 'Танк', 'Ставит рядом танк.', {
      disputed: true,
      facts: ['heist-cut'],
    }),
  ],
  regions: [
    buildRegion('east', 'East County', 'county'),
    buildRegion('west', 'West County', 'county'),
    buildRegion('harbor', 'Harbor', 'region', 'east'),
    buildRegion('old-town', 'Old Town', 'district', 'harbor'),
    { ...buildRegion('later-isle', 'Later Isle', 'region', 'west'), spoiler: 2, chapter_min: 3 },
  ],
  locations: [
    buildLocation('pier-card', 'Карта у пирса', 'collectible', 'harbor', {
      district: 'old-town',
      coord_source: 'gtadb-anchor',
      anchor: 'L1',
      x: -1200.5,
      y: 840,
      collectible: 'cards-red',
    }),
    buildLocation('dock-car', 'Машина у дока', 'vehicle', 'harbor', { vehicle: 'dock-runner' }),
    buildLocation('club-bike-spot', 'Байк у клуба', 'vehicle', 'west', { vehicle: 'club-bike' }),
    buildLocation('late-car', 'Машина третьей главы', 'vehicle', 'harbor', {
      spoiler: 2,
      chapter_min: 3,
      coord_source: 'gtadb-anchor',
      anchor: 'L2',
      x: 300,
      y: 400,
    }),
    buildLocation('hover-pad', 'Площадка', 'helipad', 'harbor', {
      district: 'old-town',
      disputed: true,
      coord_source: 'own',
    }),
  ],
  collectibles: [
    buildCollectible('cards', 'Карты', {
      kind: 'category',
      total: 48,
      required_sets: 2,
      missable: true,
      reward: 'Трофей',
    }),
    buildCollectible('cards-red', 'Красный набор', { parent: 'cards', total: 24 }),
    buildCollectible('cards-blue', 'Синий набор', { parent: 'cards', total: 24 }),
    buildCollectible('cards-gold', 'Золотой набор', { parent: 'cards', total: 4, spoiler: 2, chapter_min: 3 }),
    buildCollectible('flamingos', 'Фламинго', {
      kind: 'category',
      total: 125,
      required_for_100: 100,
      facts: ['safe-buy'],
    }),
    buildCollectible('murals', 'Фрески третьей главы', { kind: 'category', total: 5, spoiler: 2, chapter_min: 3 }),
  ],
  chapters: [1, 2, 3, 4].map((number) => ({
    id: `chapter-${number}`,
    number,
    title: number === 4 ? 'Глава 4: Кирк уходит' : `Глава ${number}: название`,
    spoiler: number === 4 ? 3 : 2,
    chapter_min: number,
    facts: [],
    ...(number === 2 ? { point_of_no_return: 'finale-2' } : {}),
    disputed: false,
  })),
  missions: [
    buildMission('opening', 'Первое дело', { playable: 'jason', missable: false }),
    buildMission('side-job', 'Подработка у Кирка', {
      type: 'stranger',
      giver: 'Кирк',
      missable: true,
      closes_when: 'finale-2',
      prerequisites: ['opening', 'late-job'],
      facts: ['ch2-fact', 'safe-buy', 'ch2-job-gone'],
    }),
    buildMission('call-back', 'Звонок', { type: 'optional', missable: true, closes_when: 'timed' }),
    buildMission('unknown-fate', 'Без сведений', { type: 'optional' }),
    buildMission('last-stand', 'Последний бой Кирка', { spoiler: 3, missable: false }),
    // Missable like the others gone with the chapter, yet shown once, as the point of no return.
    buildMission('finale-2', 'Конец второй главы', { missable: true }),
    buildMission('last-word', 'Последнее слово', { spoiler: 3, missable: false, chapter: 'chapter-3', chapter_min: 3 }),
    buildMission('late-job', 'Поздняя работа', { chapter: 'chapter-3', chapter_min: 3 }),
  ],
  vehicles: [
    buildVehicle('dock-runner', 'Declasse Runner', {
      spoiler: 1,
      chapter_min: 1,
      registrable: true,
      registration_price: 5000,
      facts: ['lost-car'],
    }),
    buildVehicle('club-bike', 'Shitzu Club', {
      type: 'motorcycle',
      edition: 'ultimate',
      available_from: 'chapter-2',
      available_until: 'chapter-2',
      registrable: true,
    }),
    buildVehicle('late-heli', 'Вертолёт третьей главы', { type: 'helicopter', chapter_min: 3 }),
    buildVehicle('finale-boat', 'Лодка из финала', { type: 'boat', spoiler: 3, chapter_min: 4 }),
  ],
  endings: [
    {
      id: 'ending-good',
      title: 'Хорошая концовка',
      spoiler: 3,
      chapter_min: 4,
      facts: ['ending-fate', 'ending-good-cash'],
      requirements: [
        { text: 'Спасти Кирка в последней главе.', claim: 'ending-fate' },
        { text: 'Накопить миллион.', claim: 'ending-fate' },
      ],
      outcome: 'Герои уезжают из города.',
      disputed: false,
    },
    {
      id: 'ending-bad',
      title: 'Плохая концовка',
      spoiler: 3,
      chapter_min: 4,
      facts: ['ending-fate'],
      requirements: [{ text: 'Принять сделку.', claim: 'ending-fate' }],
      outcome: 'Кирк погибает.',
      disputed: false,
    },
  ],
  trophies: [
    // Bronze first, so the screen's rarest-first order is its own work.
    {
      id: 'first-job',
      title: 'Первая работа',
      spoiler: 2,
      chapter_min: 1,
      facts: ['lost-car'],
      grade: 'bronze',
      missions: ['opening', 'late-job'],
      disputed: false,
    },
    {
      id: 'all-trophies',
      title: 'Все трофеи',
      spoiler: 2,
      chapter_min: 1,
      // Its topic is a chapter 2 one, closed at chapter 1.
      facts: ['ch2-fact'],
      grade: 'platinum',
      disputed: true,
    },
    {
      id: 'quiet-one',
      title: 'Тихий трофей',
      spoiler: 2,
      chapter_min: 1,
      facts: ['lost-car'],
      grade: 'bronze',
      missions: ['opening'],
      hidden: true,
      disputed: false,
    },
    {
      id: 'late-trophy',
      title: 'Поздний трофей',
      spoiler: 2,
      chapter_min: 3,
      facts: [],
      grade: 'bronze',
      disputed: false,
    },
    {
      id: 'late-secret',
      title: 'Поздний секрет',
      spoiler: 2,
      chapter_min: 3,
      facts: [],
      grade: 'gold',
      hidden: true,
      disputed: false,
    },
    {
      id: 'final-trophy',
      title: 'Трофей финала',
      spoiler: 3,
      chapter_min: 5,
      facts: [],
      grade: 'silver',
      disputed: false,
    },
    {
      id: 'odd-grade',
      title: 'Алмазный трофей',
      spoiler: 1,
      chapter_min: 1,
      facts: [],
      grade: 'diamond',
      disputed: false,
    },
  ],
};

function buildBinding(
  id: string,
  context: string,
  action: string,
  input: string,
  change: Partial<ControlBinding> = {},
): ControlBinding {
  return {
    id,
    spoiler: 0,
    chapter_min: 0,
    facts: [],
    scheme: 'default',
    context,
    action,
    input,
    disputed: false,
    ...change,
  };
}

// Fields set to undefined in `change` are left out, as the bundle leaves out what the sources do not give.
function buildSetting(
  id: string,
  path: string[],
  change: { [K in keyof GameSetting]?: GameSetting[K] | undefined } = {},
): GameSetting {
  const setting = {
    id,
    spoiler: 0,
    chapter_min: 0,
    facts: [],
    path,
    default: 'Default',
    recommended: 'Classic',
    reason: 'Бег на кресте, как в прошлых GTA.',
    audience: 'all',
    disputed: false,
    ...change,
  };
  return Object.fromEntries(
    Object.entries(setting).filter(([, value]) => value !== undefined),
  ) as unknown as GameSetting;
}

function buildCheat(id: string, input: string[], name: string, effect: string, change: Partial<Cheat> = {}): Cheat {
  return {
    id,
    spoiler: 1,
    chapter_min: 1,
    facts: [],
    input,
    name,
    effect,
    unlock_condition: 'После финала сюжета.',
    disables_trophies: true,
    disables_saves: true,
    disputed: false,
    ...change,
  };
}

function buildRegion(id: string, title: string, kind: string, parent?: string): Region {
  return { id, title, spoiler: 0, chapter_min: 0, facts: [], kind, ...(parent ? { parent } : {}), disputed: false };
}

function buildLocation(
  id: string,
  title: string,
  layer: string,
  region: string,
  change: Partial<Location> = {},
): Location {
  return {
    id,
    title,
    spoiler: 1,
    chapter_min: 1,
    facts: [],
    layer,
    region,
    landmark_hint: `Ориентир: ${title}.`,
    disputed: false,
    ...change,
  };
}

function buildCollectible(id: string, title: string, change: Partial<Collectible> = {}): Collectible {
  return {
    id,
    title,
    spoiler: 1,
    chapter_min: 1,
    facts: [],
    kind: 'set',
    progress_path: ['Progress', 'Collections', title],
    disputed: false,
    ...change,
  };
}

function buildVehicle(id: string, title: string, change: Partial<Vehicle> = {}): Vehicle {
  return {
    id,
    title,
    spoiler: 2,
    chapter_min: 2,
    facts: [],
    model: title,
    type: 'car',
    unique: false,
    registrable: false,
    disputed: false,
    ...change,
  };
}

function buildMission(id: string, title: string, change: Partial<Mission> = {}): Mission {
  return {
    id,
    title,
    spoiler: 2,
    chapter_min: 2,
    facts: [],
    chapter: 'chapter-2',
    type: 'main',
    disputed: false,
    ...change,
  };
}

export const SOURCES: SourcesFile = {
  sources: [
    { id: 'guide', name: 'Example guide', url: 'https://example.org/guide', tier: 'B' },
    { id: 'forum', name: 'Example forum', url: 'https://example.org/forum', tier: 'D' },
    { id: 'wiki-cards', name: 'Fan Wiki, Cards', url: 'https://www.fanwiki.example/cards', tier: 'C' },
    { id: 'wiki-cars', name: 'Fan Wiki, Cars', url: 'https://www.fanwiki.example/cars', tier: 'C' },
    { id: 'wiki-old', name: 'FanWiki old, Cars', url: 'https://www.fanwiki.example/old/cars', tier: 'C' },
    { id: 'anchors', name: 'Anchor set, landmarks', url: 'https://code.example/anchors/landmarks.json', tier: 'C' },
    { id: 'rockstar', name: 'Rockstar Support', url: 'https://support.example/notes', tier: 'A' },
  ],
};
