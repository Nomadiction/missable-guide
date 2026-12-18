// Closed sets of scripts/story_reference.py, in the same order. The interface names each value.
export const MISSION_TYPES = ['main', 'optional', 'stranger', 'heist'] as const;
export const PLAYABLE_HEROES = ['jason', 'lucia', 'both'] as const;
// closes_when values that name an event instead of a mission.
export const CLOSING_EVENTS = ['end_of_chapter', 'timed'] as const;

export type MissionType = (typeof MISSION_TYPES)[number];
export type PlayableHero = (typeof PLAYABLE_HEROES)[number];
export type ClosingEvent = (typeof CLOSING_EVENTS)[number];
