import { describe, expect, it } from 'vitest';

import type { Tip } from '../../../libs/bundle/bundleTypes';
import { buildGuide, MAIN_FILE } from '../../../test/fixtures/bundleFixture';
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

  it('leaves out a tip that rests only on facts the missable list shows, not one that adds to them', () => {
    const buildTip = (id: string, facts: string[]): Tip => ({
      id,
      topic: 'chapter-2-plan',
      text: 'Совет.',
      priority: 1,
      spoiler: 1,
      chapter_min: 2,
      facts,
      disputed: false,
    });
    const tips = [
      buildTip('repeat', ['ch2-gone']),
      buildTip('adds', ['ch2-gone', 'ch2-fact']),
      // The list shows only a stub for this fact, so the tip is the one place that says it.
      buildTip('of-closed-fact', ['ch2-gone-ending']),
      buildTip('no-facts', []),
      buildTip('fourth', []),
      buildTip('fifth', []),
    ];
    const view = selectChapterView({ ...MAIN_FILE, tips }, 2, CHAPTER_TWO);
    expect(readIds(view?.tips ?? [])).toEqual(['adds', 'of-closed-fact', 'no-facts', 'fourth', 'fifth']);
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

  it('leaves out what an open guide covers, with every fact of a covered mission', () => {
    const guide = buildGuide({ covers: { facts: ['ch2-gone'], missions: ['side-job'] } });
    const view = selectChapterView({ ...MAIN_FILE, guides: [guide] }, 2, CHAPTER_TWO);
    expect(readIds(view?.guides ?? [])).toEqual(['grab-shotgun']);
    expect(readIds(view?.missable ?? [])).toEqual(['call-back']);
    expect(readIds(view?.missableFacts ?? [])).toEqual(['ch2-gone-ending']);
    // The mission list of the chapter still has the covered mission.
    expect(readIds(view?.missions ?? [])).toContain('side-job');
  });

  it('takes a guide of its own mission though the guide lives under another topic', () => {
    const guide = buildGuide({ topic: 'elsewhere', mark: { kind: 'mission', id: 'side-job' } });
    const view = selectChapterView({ ...MAIN_FILE, guides: [guide] }, 2, CHAPTER_TWO);
    expect(readIds(view?.guides ?? [])).toEqual(['grab-shotgun']);
  });

  it('leaves out a tip that rests only on the facts of an open guide', () => {
    const tip: Tip = {
      id: 'tip-of-guide',
      topic: 'chapter-2-plan',
      text: 'Совет.',
      priority: 1,
      spoiler: 1,
      chapter_min: 2,
      facts: ['ch2-fact'],
      disputed: false,
    };
    const guide = buildGuide({ facts: ['ch2-gone', 'ch2-fact'] });
    expect(selectChapterView({ ...MAIN_FILE, tips: [tip], guides: [guide] }, 2, CHAPTER_TWO)?.tips).toEqual([]);
    expect(readIds(selectChapterView({ ...MAIN_FILE, tips: [tip] }, 2, CHAPTER_TWO)?.tips ?? [])).toEqual([tip.id]);
  });

  it('takes neither a guide closed by spoilers nor one of another chapter, and keeps what they cover', () => {
    const guides = [buildGuide({ spoiler: 3 }), buildGuide({ id: 'elsewhere', topic: 'money-ch2' })];
    const view = selectChapterView({ ...MAIN_FILE, guides }, 2, CHAPTER_TWO);
    expect(view?.guides).toEqual([]);
    expect(readIds(view?.missableFacts ?? [])).toEqual(['ch2-gone', 'ch2-gone-ending']);
  });

  it('lists the missions of the chapter in bundle order', () => {
    expect(readIds(selectChapterView(MAIN_FILE, 2, CHAPTER_TWO)?.missions ?? [])).toEqual([
      'opening',
      'side-job',
      'call-back',
      'unknown-fate',
      'last-stand',
      'finale-2',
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
