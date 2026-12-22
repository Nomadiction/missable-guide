import { describe, expect, it } from 'vitest';

import { MAIN_FILE } from '../../test/fixtures/bundleFixture';
import { CHAPTER_TWO } from '../../test/fixtures/settingsFixture';
import { selectShownTips } from './selectShownTips';

const readIds = (topicId: string, settings = CHAPTER_TWO) =>
  selectShownTips(MAIN_FILE.tips, new Set([topicId]), settings).map((tip) => tip.id);

describe('selectShownTips', () => {
  it('keeps the tips of the topic alone, the most urgent first', () => {
    expect(readIds('chapter-2-plan')).toEqual(['tip-1', 'tip-2', 'tip-3', 'tip-4', 'tip-5', 'tip-6', 'tip-7']);
    expect(readIds('money-ch2')).toEqual(['tip-money']);
  });

  it('leaves out a tip of a chapter the player has not reached', () => {
    expect(readIds('chapter-2-plan', { ...CHAPTER_TWO, chapter: 1 })).toEqual([]);
  });
});
