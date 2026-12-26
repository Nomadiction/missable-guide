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

  it('leaves a guide done inside the last mission until nothing else is left, even one the player started', () => {
    const inLastMission = buildGuide({
      when: { text: 'В последней миссии.', facts: ['ch2-gone'], during: 'finale-2' },
    });
    const stepMasks = { 'grab-shotgun': 1 };
    expect(selectNext([inLastMission, SIDE_GUIDE], { stepMasks })).toMatchObject({ guide: { id: 'side-guide' } });
    const missionIds = MAIN_FILE.missions.filter(({ chapter }) => chapter === 'chapter-2').map(({ id }) => id);
    const doneMissions = new Set(missionIds.filter((id) => id !== 'finale-2'));
    expect(selectNext([inLastMission], { doneMissions })).toMatchObject({ guide: { id: 'grab-shotgun' } });
    expect(selectNext([inLastMission], { doneMissions: new Set(['side-job', 'call-back']) })).toMatchObject({
      mission: { id: 'opening' },
      reason: 'story',
    });
  });

  describe('in a chapter whose point of no return runs into another mission', () => {
    // The mission after the point of no return, with a guide done inside it.
    const [finale] = MAIN_FILE.missions.filter(({ id }) => id === 'finale-2');
    const missions = finale ? [...MAIN_FILE.missions, { ...finale, id: 'aftermath', missable: false }] : [];
    const inAftermath = buildGuide({ when: { text: 'После.', facts: ['ch2-gone'], during: 'aftermath' } });
    const beforeFinale = ['opening', 'side-job', 'call-back', 'unknown-fate', 'last-stand'];
    const selectAfter = (doneMissions: string[]) => {
      const data = { ...MAIN_FILE, missions, guides: [inAftermath] };
      const view = selectChapterView(data, 2, CHAPTER_TWO);
      return view && selectNextStep(view, data.chapters, { ...NO_MARKS, doneMissions: new Set(doneMissions) });
    };

    it('offers the point of no return before the mission that follows it and what is done there', () => {
      expect(selectAfter(beforeFinale)).toMatchObject({ mission: { id: 'finale-2' }, reason: 'last' });
    });

    it('goes on past it to what is still ahead, though other missions are left, and then ends the chapter', () => {
      expect(selectAfter(['finale-2'])).toMatchObject({ kind: 'guide', guide: { id: 'grab-shotgun' } });
      expect(selectAfter(['aftermath'])).toMatchObject({ kind: 'chapter-over' });
    });
  });

  it('drops a guide whose mission is done, since its chance has gone', () => {
    const inJob = buildGuide({ when: { text: 'В подработке.', facts: ['ch2-gone'], during: 'side-job' } });
    const beforeJob = buildGuide({ when: { text: 'До подработки.', facts: ['ch2-gone'], before: 'side-job' } });
    for (const guide of [inJob, beforeJob]) {
      expect(selectNext([guide])).toMatchObject({ kind: 'guide' });
      expect(selectNext([guide], { doneMissions: new Set(['side-job']) })).toMatchObject({
        mission: { id: 'call-back' },
      });
    }
  });

  it('keeps a guide back until the mission that opens it, unless the player has started it', () => {
    const afterOpening = buildGuide({ when: { text: 'После начала.', facts: ['ch2-gone'], after: 'opening' } });
    expect(selectNext([afterOpening])).toMatchObject({ mission: { id: 'side-job' } });
    expect(selectNext([afterOpening], { doneMissions: new Set(['opening']) })).toMatchObject({ kind: 'guide' });
    expect(selectNext([afterOpening], { stepMasks: { 'grab-shotgun': 1 } })).toMatchObject({ kind: 'guide' });
  });

  it('offers a guide done inside a mission when that mission is next, not before', () => {
    const inOpening = buildGuide({ when: { text: 'В начале.', facts: ['ch2-gone'], during: 'opening' } });
    expect(selectNext([inOpening])).toMatchObject({ mission: { id: 'side-job' }, reason: 'missable' });
    const doneMissions = new Set(['side-job', 'call-back']);
    expect(selectNext([inOpening], { doneMissions })).toMatchObject({ guide: { id: 'grab-shotgun' } });
  });

  it('puts a guide with a deadline before one without, wherever they stand in the list', () => {
    const openGuide = buildGuide({
      id: 'open-guide',
      when: { text: 'В любое время.', facts: ['ch2-fact'] },
      mark: { kind: 'fact', id: 'ch2-fact' },
      covers: { facts: ['ch2-fact'], missions: [] },
    });
    const guides = [openGuide, buildGuide()];
    expect(selectNext(guides)).toMatchObject({ guide: { id: 'grab-shotgun' } });
    expect(selectNext(guides, { stepMasks: { 'open-guide': 1 } })).toMatchObject({ guide: { id: 'open-guide' } });
  });

  it('goes on with the story past a side chain, which may not end in this chapter', () => {
    const doneMissions = new Set(['side-job', 'call-back', 'opening', 'last-stand']);
    expect(selectNext([], { doneMissions })).toMatchObject({ mission: { id: 'finale-2' }, reason: 'last' });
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
