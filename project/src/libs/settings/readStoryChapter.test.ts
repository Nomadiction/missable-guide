import { describe, expect, it } from 'vitest';

import { BEFORE_STORY } from '../bundle/constants/chapters';
import { STORY_DONE } from './constants/storyDone';
import { readStoryChapter } from './readStoryChapter';

describe('readStoryChapter', () => {
  it('names the chapter of a player in the story and nothing before or after it', () => {
    expect(readStoryChapter(1)).toBe(1);
    expect(readStoryChapter(BEFORE_STORY)).toBeNull();
    expect(readStoryChapter(STORY_DONE)).toBeNull();
  });
});
