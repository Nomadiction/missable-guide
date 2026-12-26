import { describe, expect, it } from 'vitest';

import { buildGuide, MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { CHAPTER_TWO } from '../../../test/fixtures/settingsFixture';
import { countGoneItems } from './countGoneItems';
import { selectChapterView } from './selectChapterView';

describe('countGoneItems', () => {
  it('tells what is still ahead inside the closing mission, until it is done or the chapter is left', () => {
    const guide = buildGuide({ when: { text: 'В конце.', facts: ['ch2-gone'], during: 'finale-2' } });
    const countAhead = (chapter: number, doneMissions: string[], doneFacts: string[] = []) => {
      const settings = { ...CHAPTER_TWO, chapter };
      const view = selectChapterView({ ...MAIN_FILE, guides: [guide] }, 2, settings);
      const marks = { doneMissions: new Set(doneMissions), doneFacts: new Set(doneFacts) };
      return view && countGoneItems(view, settings, marks).ahead;
    };
    expect(countAhead(2, [])).toBe(1);
    expect(countAhead(2, [], ['ch2-gone'])).toBe(0);
    expect(countAhead(2, ['finale-2'])).toBe(0);
    expect(countAhead(3, [])).toBe(0);
  });

  it('counts missable missions and open facts, not the point of no return or a fact closed by spoilers', () => {
    const view = selectChapterView(MAIN_FILE, 2, CHAPTER_TWO);
    if (!view) {
      throw new Error('the fixture has no chapter 2');
    }
    const ending = view.missableFacts.find((fact) => fact.id === 'ch2-gone-ending');
    expect(ending).toBeDefined();
    const doneMissions = new Set([view.pointOfNoReturn?.id ?? '', 'side-job']);
    expect(countGoneItems(view, CHAPTER_TWO, { doneMissions, doneFacts: new Set(['ch2-gone-ending']) })).toEqual({
      done: 1,
      total: 3,
      ahead: 0,
    });
  });
});
