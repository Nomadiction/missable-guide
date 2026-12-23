import { describe, expect, it } from 'vitest';

import { readQueryWords } from './readQueryWords';

describe('readQueryWords', () => {
  it('leaves out question words, single letters and repeats', () => {
    expect(readQueryWords('где купить парашют в парашют')).toEqual(['купить', 'парашют']);
  });

  it('keeps a lone digit, since it names a chapter', () => {
    expect(readQueryWords('глава 3')).toEqual(['глава', '3']);
  });

  it('keeps question words when nothing else is typed', () => {
    expect(readQueryWords('где')).toEqual(['где']);
  });
});
