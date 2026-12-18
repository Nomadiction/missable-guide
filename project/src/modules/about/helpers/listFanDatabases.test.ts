import { describe, expect, it } from 'vitest';

import { SOURCES } from '../../../test/fixtures/bundleFixture';
import { listFanDatabases } from './listFanDatabases';

describe('listFanDatabases', () => {
  it('lists fan sites by the name most of their pages use, the most used first', () => {
    expect(listFanDatabases(SOURCES.sources)).toEqual([
      { name: 'Fan Wiki', url: 'https://www.fanwiki.example', sourceCount: 3 },
      { name: 'Anchor set', url: 'https://code.example/anchors/landmarks.json', sourceCount: 1 },
    ]);
  });

  it('puts the site with more pages first, whatever the order of the sources', () => {
    const sources = [
      { id: 'one', name: 'Small base, Page', url: 'https://small.example/page', tier: 'C' },
      { id: 'two', name: 'Big base, First', url: 'https://big.example/first', tier: 'C' },
      { id: 'three', name: 'Big base, Second', url: 'https://big.example/second', tier: 'C' },
    ];
    expect(listFanDatabases(sources).map((base) => base.name)).toEqual(['Big base', 'Small base']);
  });

  it('keeps the first name when two names are used equally often', () => {
    const sources = [
      { id: 'one', name: 'Alpha, Page', url: 'https://alpha.example/one', tier: 'C' },
      { id: 'two', name: 'Beta, Page', url: 'https://alpha.example/two', tier: 'C' },
    ];
    expect(listFanDatabases(sources)[0]?.name).toBe('Alpha');
  });

  it('leaves out every tier but C', () => {
    const others = SOURCES.sources.filter((source) => source.tier !== 'C');
    expect(listFanDatabases(others)).toEqual([]);
  });
});
