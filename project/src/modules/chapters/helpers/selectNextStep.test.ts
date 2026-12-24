import { describe, expect, it } from 'vitest';

import type { Guide, MainFile } from '../../../libs/bundle/bundleTypes';
import { buildGuide, MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { CHAPTER_TWO } from '../../../test/fixtures/settingsFixture';
import { selectChapterView } from './selectChapterView';
import { selectNextStep } from './selectNextStep';

const NO_MARKS = { doneFacts: new Set<string>(), doneMissions: new Set<string>(), stepMasks: {} };
const SIDE_GUIDE = buildGuide({
  id: 'side-guide',
  mark: { kind: 'mission', id: 'side-job' },
  covers: { facts: [], missions: ['side-job'] },
});

function selectNext(guides: Guide[], marks: Partial<typeof NO_MARKS> = {}, chapterNumber = 2) {
  const data: MainFile = { ...MAIN_FILE, guides };
  const view = selectChapterView(data, chapterNumber, { ...CHAPTER_TWO, chapter: 'done' });
  if (!view) {
    throw new Error('The fixture has no such chapter.');
  }
  return selectNextStep(view, data.chapters, { ...NO_MARKS, ...marks });
}

describe('selectNextStep', () => {
  it('goes on with the guide the player started before the one that comes first', () => {
    const next = selectNext([buildGuide(), SIDE_GUIDE], { stepMasks: { 'side-guide': 1 } });
    // Step 1 is ticked, and the next in the list is stored under number 3.
    expect(next).toMatchObject({
      kind: 'guide',
      guide: { id: 'side-guide' },
      step: { n: 3 },
      position: 2,
      doneCount: 1,
    });
  });

  it('starts the first guide not done when none is started', () => {
    const next = selectNext([buildGuide(), SIDE_GUIDE], { doneFacts: new Set(['ch2-gone']) });
    expect(next).toMatchObject({ kind: 'guide', guide: { id: 'side-guide' }, position: 1, doneCount: 0 });
  });

  it('names what the chapter takes away, then the story, then the mission that ends it', () => {
    const missionIds = MAIN_FILE.missions.filter(({ chapter }) => chapter === 'chapter-2').map(({ id }) => id);
    const reach = (...ids: string[]) => selectNext([], { doneMissions: new Set(ids) });
    expect(reach('opening')).toMatchObject({ mission: { id: 'side-job' }, reason: 'missable' });
    expect(reach('side-job', 'call-back')).toMatchObject({ mission: { id: 'opening' }, reason: 'story' });
    expect(reach(...missionIds.filter((id) => id !== 'finale-2'))).toMatchObject({
      mission: { id: 'finale-2' },
      reason: 'last',
    });
  });

  it('says the chapter is over once its last mission is done, whatever else is left', () => {
    const next = selectNext([buildGuide()], { doneMissions: new Set(['finale-2']) });
    expect(next).toEqual({ kind: 'chapter-over', nextNumber: 3 });
  });

  it('needs every mission of a chapter without a point of no return, and knows when the story ends', () => {
    expect(selectNext([], { doneMissions: new Set(['last-word']) }, 3)).toMatchObject({ mission: { id: 'late-job' } });
    expect(selectNext([], { doneMissions: new Set(['last-word', 'late-job']) }, 3)).toEqual({
      kind: 'chapter-over',
      nextNumber: 4,
    });
    expect(selectNext([], {}, 4)).toEqual({ kind: 'chapter-over', nextNumber: null });
  });
});
