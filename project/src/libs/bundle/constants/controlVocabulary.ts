// Control schemes the bundle describes. Left-Handed has no bindings in the data yet.
export const CONTROL_SCHEMES = ['default', 'classic'] as const;
export type ControlScheme = (typeof CONTROL_SCHEMES)[number];

// Contexts of a binding in the order a player meets them: on foot first, the menu-wide buttons last.
export const CONTROL_CONTEXTS = [
  'on_foot',
  'aiming',
  'melee',
  'vehicle',
  'bicycle',
  'aircraft',
  'swimming',
  'parachute',
  'general',
] as const;
export type ControlContext = (typeof CONTROL_CONTEXTS)[number];

// Whom a recommended game setting suits. The screen labels every audience but "all".
export const SETTING_AUDIENCES = ['all', 'classic_gta_player', 'newcomer'] as const;
export type SettingAudience = (typeof SETTING_AUDIENCES)[number];
