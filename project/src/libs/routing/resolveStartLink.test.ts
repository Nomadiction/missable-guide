import { describe, expect, it } from 'vitest';

import { resolveStartLink } from './resolveStartLink';

describe('resolveStartLink', () => {
  it('opens the screen of a record by its kind and id', () => {
    expect(resolveStartLink('mission_ch1-intro')).toBe('/mission/ch1-intro');
    expect(resolveStartLink('place_vice-city')).toBe('/map/vice-city');
    expect(resolveStartLink('chapter_2')).toBe('/chapter/2');
    expect(resolveStartLink('point_pier-card')).toBe('/map?point=pier-card');
    expect(resolveStartLink('guide_grab-shotgun')).toBe('/guide/grab-shotgun');
  });

  it('opens a screen without an id by its kind alone', () => {
    expect(resolveStartLink('map')).toBe('/map');
  });

  it('refuses a kind it does not know, a missing or extra id and an id with other characters', () => {
    expect(resolveStartLink('constructor_x')).toBeNull();
    // A name every object has must not pass for a kind.
    expect(resolveStartLink('toString')).toBeNull();
    expect(resolveStartLink('settings')).toBeNull();
    expect(resolveStartLink('mission')).toBeNull();
    expect(resolveStartLink('mission_')).toBeNull();
    expect(resolveStartLink('map_vice')).toBeNull();
    expect(resolveStartLink('mission_a_b')).toBeNull();
  });
});
