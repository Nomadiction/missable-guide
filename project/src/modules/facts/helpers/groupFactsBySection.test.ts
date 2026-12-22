import { describe, expect, it } from 'vitest';

import { MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { pickById } from '../../../test/pickById';
import { groupFactsBySection } from './groupFactsBySection';

const SECTIONS = [
  { id: 'cars', title: 'Машины', facts: ['lost-car'] },
  { id: 'deals', title: 'Сделки', facts: ['heist-cut', 'safe-buy'] },
];

const readGroups = (factIds: string[]) =>
  groupFactsBySection(
    factIds.map((id) => pickById(MAIN_FILE.facts, id)),
    SECTIONS,
  ).map((group) => [group.section?.id, group.facts.map((fact) => fact.id)]);

describe('groupFactsBySection', () => {
  it('follows the order of the sections, not of the facts', () => {
    expect(readGroups(['safe-buy', 'lost-car', 'heist-cut'])).toEqual([
      ['cars', ['lost-car']],
      ['deals', ['heist-cut', 'safe-buy']],
    ]);
  });

  it('drops a section with no fact left', () => {
    expect(readGroups(['safe-buy'])).toEqual([['deals', ['safe-buy']]]);
  });

  it('keeps the facts of a topic without sections in one group, and makes none of no facts', () => {
    const fact = pickById(MAIN_FILE.facts, 'safe-buy');
    expect(groupFactsBySection([fact], [])).toEqual([{ section: null, facts: [fact] }]);
    expect(groupFactsBySection([], [])).toEqual([]);
  });
});
