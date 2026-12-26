// Wire shapes of the bundle written by scripts/build_bundle.py, with docs/design/03-bundle.md as the contract.

export type BundleLanguage = 'ru' | 'en';
export type SpoilerLevel = 0 | 1 | 2 | 3;
export type FactStatus = 'verified' | 'disputed';
export type Confidence = 'low' | 'medium' | 'high';

export interface PatchInfo {
  id: string;
  name: string;
  released_at: string;
  notes_url: string | null;
}

export interface IdReplacement {
  kind: string;
  old: string;
  new: string;
}

export interface BundleManifest {
  version: string;
  built_at: string;
  patch: PatchInfo | null;
  files: Record<BundleLanguage, string>;
  sources: string;
  // A drawing per language, so the Russian one can name the kind of place in Russian, then per grid.
  maps: Record<BundleLanguage, Record<string, string>>;
  // Height of each grid's drawing in pixels, so its place is held while the file loads.
  map_heights: Record<string, number>;
  replacements: IdReplacement[];
  attribution: string;
}

export interface FactVariant {
  text: string;
  sources: string[];
}

export interface Fact {
  id: string;
  topic: string;
  text: string;
  status: FactStatus;
  confidence: Confidence;
  spoiler: SpoilerLevel;
  chapter_min: number;
  from_chapter: number;
  missable: boolean;
  // The text names a trophy the game hides until it is earned.
  names_hidden_trophy?: boolean;
  checked_at: string;
  patch: string;
  sources: string[];
  variants: FactVariant[];
}

export interface Topic {
  id: string;
  title: string;
  // Kept as text: a newer bundle may carry a group this build does not know (isTopicGroup).
  group: string;
  spoiler: SpoilerLevel;
  chapter_min: number;
  facts: string[];
  // Id of the chapter the topic is about, only on chapter topics.
  chapter?: string;
  // Parts of a long topic in reading order, every fact in exactly one. A short topic has none.
  sections?: TopicSection[];
}

export interface TopicSection {
  id: string;
  title: string;
  facts: string[];
}

export interface Chapter {
  id: string;
  number: number;
  title: string;
  spoiler: SpoilerLevel;
  chapter_min: number;
  facts: string[];
  // Id of the mission after which the chapter cannot be returned to.
  point_of_no_return?: string;
  disputed: boolean;
}

// Optional fields are left out of the bundle when the sources do not say.
export interface Mission {
  id: string;
  title: string;
  spoiler: SpoilerLevel;
  chapter_min: number;
  facts: string[];
  chapter: string;
  // Kept as text, like Topic.group: a newer bundle may carry a value this build cannot name.
  type: string;
  playable?: string;
  giver?: string;
  missable?: boolean;
  // A mission id, or an event of CLOSING_EVENTS.
  closes_when?: string;
  prerequisites?: string[];
  disputed: boolean;
}

export interface Vehicle {
  id: string;
  title: string;
  spoiler: SpoilerLevel;
  chapter_min: number;
  facts: string[];
  manufacturer?: string;
  model: string;
  // Kept as text, like Mission.type: a newer bundle may carry a value this build cannot name.
  type: string;
  unique: boolean;
  registrable: boolean;
  // Dollars, 0 is free. Present only when registrable and when the sources give it.
  registration_price?: number;
  edition?: string;
  // Chapter ids.
  available_from?: string;
  available_until?: string;
  disputed: boolean;
}

export interface EndingRequirement {
  text: string;
  // The fact the requirement rests on.
  claim: string;
}

export interface Ending {
  id: string;
  title: string;
  spoiler: SpoilerLevel;
  chapter_min: number;
  facts: string[];
  requirements: EndingRequirement[];
  outcome: string;
  disputed: boolean;
}

export interface Trophy {
  id: string;
  title: string;
  spoiler: SpoilerLevel;
  chapter_min: number;
  facts: string[];
  // Kept as text, like Vehicle.type: a newer bundle may carry a grade this build cannot name.
  grade: string;
  // The game hides the trophy's name until it is earned.
  hidden?: boolean;
  missions?: string[];
  disputed: boolean;
}

export interface Tip {
  id: string;
  topic: string;
  text: string;
  // 1 comes first.
  priority: number;
  // The tip's own level and chapter, or its topic's for whichever the data does not give.
  spoiler: SpoilerLevel;
  chapter_min: number;
  facts: string[];
  disputed: boolean;
}

// A binding as the bundle writes it: `input` in the notation of libs/bundle/constants/controllerInput.ts.
export interface ControlBinding {
  id: string;
  spoiler: SpoilerLevel;
  chapter_min: number;
  facts: string[];
  scheme: string;
  context: string;
  action: string;
  input: string;
  disputed: boolean;
}

export interface GameSetting {
  id: string;
  spoiler: SpoilerLevel;
  chapter_min: number;
  facts: string[];
  // Menu levels in the game's own English names, from the top.
  path: string[];
  // A switch is a boolean, a slider a number, a list choice its menu name.
  default: string | number | boolean;
  // Absent, together with the reason, when we suggest keeping the default.
  recommended?: string | number | boolean;
  reason?: string;
  audience: string;
  disputed: boolean;
}

export interface Cheat {
  id: string;
  spoiler: SpoilerLevel;
  chapter_min: number;
  facts: string[];
  // Buttons pressed one after another.
  input: string[];
  // As the game shows it, in English in both languages.
  name: string;
  effect: string;
  unlock_condition: string;
  disables_trophies: boolean;
  disables_saves: boolean;
  disputed: boolean;
}

// A county, region or district of the scheme. Places without a parent sit on the grid of the whole state.
export interface Region {
  id: string;
  title: string;
  spoiler: SpoilerLevel;
  chapter_min: number;
  facts: string[];
  kind: string;
  parent?: string;
  // Guides whose "where" line names the place. A bundle saved on the device before 2026-12-24 has none.
  guides?: string[];
  disputed: boolean;
}

// A point known by its place and words that find it. Some carry rough coordinates from gtadb anchors.
export interface Location {
  id: string;
  title: string;
  spoiler: SpoilerLevel;
  chapter_min: number;
  facts: string[];
  // Kept as text: a newer bundle may add a layer, and the map lists it without a new build.
  layer: string;
  region: string;
  district?: string;
  landmark_hint: string;
  // Id of the last chapter the point is there in.
  available_until?: string;
  // The collection or set of a collectible point, the vehicle of a vehicle point.
  collectible?: string;
  vehicle?: string;
  coord_source?: string;
  // Game metres, present with coord_source. The anchor is the gtadb landmark they come from, for gtadb-anchor only.
  x?: number;
  y?: number;
  anchor?: string;
  disputed: boolean;
}

// A collection category, or one set inside a category (`parent`).
export interface Collectible {
  id: string;
  title: string;
  spoiler: SpoilerLevel;
  chapter_min: number;
  facts: string[];
  kind: string;
  parent?: string;
  total?: number;
  required_sets?: number;
  required_for_100?: number;
  // Menu levels of the game's own progress screen, in its English names.
  progress_path?: string[];
  missable?: boolean;
  reward?: string;
  disputed: boolean;
}

// A line of a guide with the facts it rests on.
export interface GuideText {
  text: string;
  facts: string[];
}

export interface GuideStep extends GuideText {
  // Kept for good once released: the player's tick of the step is stored under it. Steps are shown in list order.
  n: number;
}

// The mark that says a guide is done. It is the tick a fact or a mission already has, so older ticks count too.
export interface GuideMark {
  kind: 'fact' | 'mission';
  id: string;
}

// One thing to do, told step by step. Optional fields are left out when the sources do not say.
export interface Guide {
  id: string;
  topic: string;
  title: string;
  spoiler: SpoilerLevel;
  chapter_min: number;
  // A short label, such as "$3,400".
  reward?: GuideText;
  why?: GuideText;
  steps: GuideStep[];
  where?: GuideText & { location?: string };
  // `after` is the mission that opens the chance, `before` the one that ends it, `during` the only one it exists in.
  when?: GuideText & { after?: string; before?: string; during?: string };
  if_missed?: GuideText;
  tip?: GuideText;
  mark: GuideMark;
  // What the guide replaces in the lists of its chapter, the mark included.
  covers: { facts: string[]; missions: string[] };
  facts: string[];
  disputed: boolean;
}

export interface MainFile {
  lang: BundleLanguage;
  groups: string[];
  patches: PatchInfo[];
  topics: Topic[];
  guides: Guide[];
  facts: Fact[];
  tips: Tip[];
  controls: ControlBinding[];
  settings: GameSetting[];
  cheats: Cheat[];
  chapters: Chapter[];
  missions: Mission[];
  regions: Region[];
  locations: Location[];
  collectibles: Collectible[];
  vehicles: Vehicle[];
  endings: Ending[];
  trophies: Trophy[];
}

export interface Source {
  id: string;
  name: string;
  url: string;
  tier: string;
}

export interface SourcesFile {
  sources: Source[];
}
