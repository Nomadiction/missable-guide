import { expect, it } from 'vitest';

import { MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { buildGuide } from '../../../test/fixtures/bundleFixture';
import { countMarks } from './countMarks';
import { keepKnownMarks } from './keepKnownMarks';
import { mergeMarks } from './mergeMarks';

it('keeps what either side has marked', () => {
  const own = {
    counts: { flamingos: 7 },
    missions: ['opening'],
    facts: ['own-fact'],
    locations: ['own-point'],
    steps: { guide: 0b001 },
  };
  const added = {
    counts: { flamingos: 3, cards: 2 },
    missions: ['opening', 'side-job'],
    facts: ['added-fact'],
    locations: ['added-point'],
    steps: { guide: 0b100 },
  };
  const both = mergeMarks(own, added);
  expect(both).toEqual({
    counts: { flamingos: 7, cards: 2 },
    missions: ['opening', 'side-job'],
    facts: ['own-fact', 'added-fact'],
    locations: ['own-point', 'added-point'],
    steps: { guide: 0b101 },
  });
  expect(countMarks(both)).toBe(16);
});

it('keeps only records of this build, under their new ids and within their size', () => {
  const data = { ...MAIN_FILE, guides: [buildGuide()] };
  const marks = {
    counts: { 'pink-birds': 500, unknown: 3 },
    missions: ['side-job', 'gone'],
    facts: ['ch2-gone', 'gone'],
    locations: ['pier-card', 'gone'],
    // The fixture has steps 1, 3 and 2, so the fourth bit belongs to no step.
    steps: { 'grab-shotgun': 0b1001, unknown: 1 },
  };
  expect(keepKnownMarks(marks, data, [{ kind: 'collectibles', old: 'pink-birds', new: 'flamingos' }])).toEqual({
    counts: { flamingos: 125 },
    missions: ['side-job'],
    facts: ['ch2-gone'],
    locations: ['pier-card'],
    steps: { 'grab-shotgun': 1 },
  });
});
