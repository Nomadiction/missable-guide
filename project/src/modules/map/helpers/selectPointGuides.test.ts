import { expect, it } from 'vitest';

import type { Guide } from '../../../libs/bundle/bundleTypes';
import { CHAPTER_TWO } from '../../../test/fixtures/settingsFixture';
import { selectPointGuides } from './selectPointGuides';

const buildGuide = (id: string, location?: string, chapter = 1): Guide => ({
  id,
  topic: 'topic',
  title: id,
  spoiler: 2,
  chapter_min: chapter,
  steps: [],
  where: { text: 'Somewhere', facts: [], ...(location ? { location } : {}) },
  mark: { kind: 'fact', id },
  covers: { facts: [], missions: [] },
  facts: [],
  disputed: false,
});

it('gathers the guides of each point and names none of a later chapter', () => {
  const guides = [
    buildGuide('first', 'pier'),
    buildGuide('second', 'pier'),
    buildGuide('nowhere'),
    buildGuide('later', 'dock', 5),
  ];
  const byPoint = selectPointGuides(guides, CHAPTER_TWO);
  expect([...byPoint.keys()]).toEqual(['pier']);
  expect(byPoint.get('pier')?.map(({ id }) => id)).toEqual(['first', 'second']);
});
