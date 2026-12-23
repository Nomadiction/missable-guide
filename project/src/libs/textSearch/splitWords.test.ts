import { describe, expect, it } from 'vitest';

import { splitWords } from './splitWords';

describe('splitWords', () => {
  it('lowers the case, reads "ё" as "е" and drops punctuation', () => {
    expect(splitWords('Её дом, "Vice City"!')).toEqual(['ее', 'дом', 'vice', 'city']);
  });

  it.each(['$10,000', '10 000', '10\u00a0000', '10000'])('reads %s as one number', (text) => {
    expect(splitWords(text)).toEqual(['10000']);
  });

  it('keeps numbers that only stand side by side apart', () => {
    expect(splitWords('глава 2 100 очков, 5 1234')).toEqual(['глава', '2100', 'очков', '5', '1234']);
  });
});
