import { expect, it } from 'vitest';

import { buildGuide } from '../../../test/fixtures/bundleFixture';
import { finishFullGuides } from './finishFullGuides';

const NONE = { counts: {}, missions: [], facts: [], locations: [], steps: {} };

it('marks a guide done once every step of it is, and leaves the rest as they are', () => {
  const guides = [
    buildGuide(),
    buildGuide({ id: 'of-mission', mark: { kind: 'mission', id: 'side-job' } }),
    buildGuide({ id: 'half-done', mark: { kind: 'fact', id: 'safe-buy' } }),
  ];
  const marks = {
    ...NONE,
    facts: ['ch2-gone'],
    steps: { 'grab-shotgun': 0b111, 'of-mission': 0b111, 'half-done': 0b011 },
  };
  expect(finishFullGuides(marks, guides)).toEqual({
    ...NONE,
    missions: ['side-job'],
    facts: ['ch2-gone'],
    steps: { 'half-done': 0b011 },
  });
});
