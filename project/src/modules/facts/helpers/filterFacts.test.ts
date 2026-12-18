import { describe, expect, it } from 'vitest';

import { MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { filterFacts } from './filterFacts';

const readIds = (facts: { id: string }[]) => facts.map((fact) => fact.id);

describe('filterFacts', () => {
  it('keeps only what can be missed', () => {
    expect(readIds(filterFacts(MAIN_FILE.facts, { onlyMissable: true, onlyMyChapter: false }, 2))).toEqual([
      'lost-car',
      'ch2-gone',
      'ch2-job-gone',
      'ch2-gone-ending',
    ]);
  });

  it('keeps only facts of the chosen chapter', () => {
    expect(readIds(filterFacts(MAIN_FILE.facts, { onlyMissable: false, onlyMyChapter: true }, 2))).toEqual([
      'safe-buy',
      'lost-car',
      'late-twist',
      'ch2-fact',
      'ch2-gone',
      'ch2-job-gone',
      'ch2-gone-ending',
    ]);
  });

  it('ignores the chapter filter before the story and after it', () => {
    const all = readIds(MAIN_FILE.facts);
    expect(readIds(filterFacts(MAIN_FILE.facts, { onlyMissable: false, onlyMyChapter: true }, 0))).toEqual(all);
    expect(readIds(filterFacts(MAIN_FILE.facts, { onlyMissable: false, onlyMyChapter: true }, 'done'))).toEqual(all);
  });
});
