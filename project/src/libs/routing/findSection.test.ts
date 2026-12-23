import { describe, expect, it } from 'vitest';

import { findSection } from './findSection';

describe('findSection', () => {
  it.each([
    ['/', 'chapter'],
    ['/chapter/3', 'chapter'],
    ['/mission/opening', 'chapter'],
    ['/guide/grab-shotgun', 'chapter'],
    ['/map/harbor', 'map'],
    ['/topic/money-ch2', 'reference'],
    ['/cheats', 'reference'],
    ['/progress', 'progress'],
    ['/search', null],
    ['/settings/about', null],
  ])('puts %s under %s', (pathname, section) => {
    expect(findSection(pathname)).toBe(section);
  });
});
