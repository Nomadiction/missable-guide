import { describe, expect, it } from 'vitest';

import { BEFORE_STORY } from '../../../libs/bundle/constants/chapters';
import { STORY_DONE } from '../../../libs/settings/constants/storyDone';
import { selectHomeChapter } from './selectHomeChapter';

describe('selectHomeChapter', () => {
  it('opens the player chapter inside the story and none before or after it', () => {
    expect(selectHomeChapter(BEFORE_STORY)).toBeNull();
    expect(selectHomeChapter(3)).toBe(3);
    expect(selectHomeChapter(STORY_DONE)).toBeNull();
  });
});
