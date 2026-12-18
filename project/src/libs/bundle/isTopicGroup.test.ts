import { describe, expect, it } from 'vitest';

import { TOPIC_GROUPS } from './constants/topicGroups';
import { isTopicGroup } from './isTopicGroup';

describe('isTopicGroup', () => {
  it('knows every group of this build and nothing else', () => {
    expect(TOPIC_GROUPS.every(isTopicGroup)).toBe(true);
    expect(isTopicGroup('future-group')).toBe(false);
  });
});
