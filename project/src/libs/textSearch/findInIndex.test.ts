import { describe, expect, it } from 'vitest';

import { buildTextIndex, indexRecords } from './indexRecords';
import { findInIndex } from './findInIndex';

// Each record is its own list of texts, the name first.
function findNames(query: string, texts: [name: string, ...rest: string[]][]) {
  const index = buildTextIndex({ all: indexRecords(texts, (record) => record) });
  return findInIndex(query, index, texts.length).results.all.map(([name]) => name);
}

describe('findInIndex', () => {
  it('lists a record that holds more of the words before one that holds a single rare word', () => {
    expect(
      findNames('red boat lagoon', [['Lagoon'], ['Red boat'], ['Red boat shed'], ['Red boat ramp'], ['Red boat dock']]),
    ).toEqual(['Red boat', 'Red boat shed', 'Red boat ramp', 'Red boat dock', 'Lagoon']);
  });

  it('lists no record that holds only the action of the query, unless the query is that action alone', () => {
    const texts: [string][] = [['Buy a parachute'], ['Parachute jumps'], ['Buy a garage']];
    expect(findNames('buy parachute', texts)).toEqual(['Buy a parachute', 'Parachute jumps']);
    expect(findNames('buy', texts)).toEqual(['Buy a parachute', 'Buy a garage']);
    // Here no record holds both words, so the garage would be as good a match as the jumps.
    expect(findNames('buying parachute', texts.slice(1))).toEqual(['Parachute jumps']);
    expect(findNames('buy dolphin', texts)).toEqual([]);
  });

  it('takes another form of a word that has no synonyms for the word itself, not for a typo', () => {
    const index = buildTextIndex({ all: indexRecords(['Балкон у воды', 'Причал'], (text) => [text]) });
    expect(findInIndex('балконом', index, 1)).toEqual({ isExact: true, results: { all: ['Балкон у воды'] } });
  });

  it('puts a record of the typed name before a shorter one that only mentions it', () => {
    expect(
      findNames('capri classic', [
        ['Woodhatch', 'Near Capri Classic'],
        ['Capri Classic', 'A tall green house with a balcony over the water'],
      ]),
    ).toEqual(['Capri Classic', 'Woodhatch']);
  });
});
