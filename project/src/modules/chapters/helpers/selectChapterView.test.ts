import { describe, expect, it } from 'vitest';

import type { Tip } from '../../../libs/bundle/bundleTypes';
import { MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { CHAPTER_TWO } from '../../../test/fixtures/settingsFixture';
import { selectChapterView } from './selectChapterView';

const readIds = (records: { id: string }[]) => records.map((record) => record.id);

describe('selectChapterView', () => {
  it('puts the point of no return apart from the other missions that are gone with the chapter', () => {
    const view = selectChapterView(MAIN_FILE, 2, CHAPTER_TWO);
    expect(view?.pointOfNoReturn?.id).toBe('finale-2');
    // A mission whose sources do not say whether it can be missed is not called missable.
    expect(readIds(view?.missable ?? [])).toEqual(['side-job', 'call-back']);
  });

  it('never shows a tip that tells an ending, even with every spoiler allowed', () => {
    const view = selectChapterView(MAIN_FILE, 2, { ...CHAPTER_TWO, spoilerMode: 'all' });
    expect(view?.tips.map((tip) => tip.id)).not.toContain('tip-ending');
    expect(view?.tips).toHaveLength(5);
  });

  it('shows a tip of an ending topic when the tip itself spoils nothing', () => {
    const safeTip: Tip = {
      id: 'tip-safe',
      topic: 'chapter-2-fate',
      text: 'Совет без спойлера.',
      priority: 0,
      spoiler: 1,
      chapter_min: 2,
      facts: [],
      disputed: false,
    };
    const view = selectChapterView({ ...MAIN_FILE, tips: [safeTip] }, 2, CHAPTER_TWO);
    expect(readIds(view?.tips ?? [])).toEqual(['tip-safe']);
  });

  it('hides a chapter tip from a player who has not reached the chapter, unless every spoiler is allowed', () => {
    const earlier = { ...CHAPTER_TWO, chapter: 1 };
    expect(selectChapterView(MAIN_FILE, 2, earlier)?.tips).toEqual([]);
    expect(selectChapterView(MAIN_FILE, 2, { ...earlier, spoilerMode: 'all' })?.tips).toHaveLength(5);
  });

  it('takes the first tips of the chapter topics by priority and nothing from other topics', () => {
    const view = selectChapterView(MAIN_FILE, 2, CHAPTER_TWO);
    expect(view?.tips.map((tip) => tip.priority)).toEqual([1, 2, 3, 4, 5]);
    expect(readIds(view?.topics ?? [])).toEqual(['chapter-2-plan', 'chapter-2-fate']);
  });

  it('lists missable facts of the chapter topics once, leaving out those a missable mission already brings', () => {
    const view = selectChapterView(MAIN_FILE, 2, CHAPTER_TWO);
    expect(readIds(view?.missableFacts ?? [])).toEqual(['ch2-gone', 'ch2-gone-ending']);
  });

  it('lists the missions of the chapter in bundle order', () => {
    expect(readIds(selectChapterView(MAIN_FILE, 2, CHAPTER_TWO)?.missions ?? [])).toEqual([
      'opening',
      'side-job',
      'call-back',
      'unknown-fate',
      'finale-2',
      'last-stand',
    ]);
  });

  it('locks a chapter the player has not reached, unless every spoiler is allowed', () => {
    expect(selectChapterView(MAIN_FILE, 3, CHAPTER_TWO)?.visibility).toBe('until-chapter');
    expect(selectChapterView(MAIN_FILE, 3, { ...CHAPTER_TWO, spoilerMode: 'all' })?.visibility).toBe('shown');
    expect(selectChapterView(MAIN_FILE, 2, CHAPTER_TWO)?.visibility).toBe('shown');
  });

  it('knows no chapter the bundle does not have', () => {
    expect(selectChapterView(MAIN_FILE, 9, CHAPTER_TWO)).toBeNull();
  });
});
