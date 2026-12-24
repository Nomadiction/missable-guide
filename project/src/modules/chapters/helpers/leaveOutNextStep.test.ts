import { expect, it } from 'vitest';

import { buildGuide, MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { CHAPTER_TWO } from '../../../test/fixtures/settingsFixture';
import { pickById } from '../../../test/pickById';
import { leaveOutNextStep } from './leaveOutNextStep';
import { type ChapterView, selectChapterView } from './selectChapterView';

it('leaves out of the chapter only what the next step already shows', () => {
  const guide = buildGuide();
  const view = selectChapterView({ ...MAIN_FILE, guides: [guide] }, 2, CHAPTER_TWO) as ChapterView;
  const step = guide.steps[0] as (typeof guide.steps)[number];
  expect(leaveOutNextStep(view, { kind: 'guide', guide, step, position: 1, doneCount: 0 })).toEqual({
    ...view,
    guides: [],
  });
  const mission = pickById(MAIN_FILE.missions, 'side-job');
  const { missable, guides } = leaveOutNextStep(view, { kind: 'mission', mission, reason: 'missable' });
  expect(missable).toEqual(view.missable.filter(({ id }) => id !== 'side-job'));
  expect(view.missable.length - missable.length).toBe(1);
  expect(guides).toEqual([guide]);
  expect(leaveOutNextStep(view, { kind: 'chapter-over', nextNumber: 3 })).toBe(view);
});
