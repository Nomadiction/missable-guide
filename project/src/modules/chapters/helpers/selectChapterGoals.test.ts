import { describe, expect, it } from 'vitest';

import { MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { CHAPTER_TWO } from '../../../test/fixtures/settingsFixture';
import type { PlayerChapter } from '../../../libs/settings/settingsTypes';
import { selectChapterGoals } from './selectChapterGoals';

function readGoals(chapter: PlayerChapter, doneMissions: string[] = []) {
  const marks = { doneFacts: new Set<string>(), doneMissions: new Set(doneMissions) };
  return selectChapterGoals(MAIN_FILE, { ...CHAPTER_TWO, chapter }, marks).map((goal) => [
    goal.chapter.number,
    goal.isPast,
  ]);
}

describe('selectChapterGoals', () => {
  it('starts with the chapter the player is in and puts the past ones last', () => {
    expect(readGoals(3)).toEqual([
      [3, false],
      [4, false],
      [1, true],
      [2, true],
    ]);
  });

  it('counts a chapter as past once its point of no return is ticked, and every one after the story', () => {
    expect(readGoals(2, ['finale-2'])).toContainEqual([2, true]);
    expect(readGoals('done').every(([, isPast]) => isPast)).toBe(true);
  });
});
