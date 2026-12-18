import { describe, expect, it } from 'vitest';

import { indexArtByName } from './indexArtByName';

describe('indexArtByName', () => {
  it('keys each file by its name without folder and extension', () => {
    const files = {
      '../assets/groups/money.webp': '/assets/money-1a2b.webp',
      '../assets/groups/world.webp': '/assets/world-3c4d.webp',
    };
    expect(indexArtByName(files)).toEqual({ money: '/assets/money-1a2b.webp', world: '/assets/world-3c4d.webp' });
  });
});
