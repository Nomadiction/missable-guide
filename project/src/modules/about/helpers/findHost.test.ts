import { describe, expect, it } from 'vitest';

import { findHost } from './findHost';

describe('findHost', () => {
  it('names the site without "www."', () => {
    expect(findHost('https://www.gtabase.com/grand-theft-auto-vi/')).toBe('gtabase.com');
    expect(findHost('https://gta.wiki/wiki/Cards')).toBe('gta.wiki');
  });
});
