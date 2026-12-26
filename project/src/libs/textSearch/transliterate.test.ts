import { describe, expect, it } from 'vitest';

import { transliterate } from './transliterate';

describe('transliterate', () => {
  it('writes a Russian spelling of a name in Latin letters and leaves the rest alone', () => {
    expect(transliterate('султан')).toBe('sultan');
    expect(transliterate('чита')).toBe('chita');
    expect(transliterate('sm-69')).toBe('sm-69');
  });
});
