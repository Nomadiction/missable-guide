import { describe, expect, it } from 'vitest';

import { MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { CHAPTER_TWO } from '../../../test/fixtures/settingsFixture';
import { countGoneItems } from './countGoneItems';
import { selectChapterView } from './selectChapterView';

describe('countGoneItems', () => {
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
    });
  });
});
