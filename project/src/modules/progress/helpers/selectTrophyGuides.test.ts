import { describe, expect, it } from 'vitest';

import { buildGuide, MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { TROPHY_TOPIC_ID } from '../constants/planTopics';
import { selectTrophyGuides } from './selectTrophyGuides';

describe('selectTrophyGuides', () => {
  it('takes the guides of the trophy topic and those of any topic that end in a fact of a trophy', () => {
    const guides = [
      buildGuide({ id: 'plain' }),
      buildGuide({ id: 'of-topic', topic: TROPHY_TOPIC_ID }),
      // The fact the bronze trophy of the fixture rests on.
      buildGuide({ id: 'of-fact', mark: { kind: 'fact', id: 'lost-car' } }),
      buildGuide({ id: 'of-mission', mark: { kind: 'mission', id: 'lost-car' } }),
    ];
    const { trophies } = MAIN_FILE;
    expect(selectTrophyGuides({ guides, trophies }).map(({ id }) => id)).toEqual(['of-topic', 'of-fact']);
  });
});
