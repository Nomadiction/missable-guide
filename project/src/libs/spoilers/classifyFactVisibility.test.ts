import { describe, expect, it } from 'vitest';

import { classifyFactVisibility } from './classifyFactVisibility';

const MY_CHAPTER = { chapter: 2, spoilerMode: 'my-chapter' } as const;

describe('classifyFactVisibility', () => {
  it('shows levels 0 and 1 whatever the chapter', () => {
    expect(classifyFactVisibility({ spoiler: 0, chapter_min: 5 }, { chapter: 0, spoilerMode: 'my-chapter' })).toBe(
      'shown',
    );
    expect(classifyFactVisibility({ spoiler: 1, chapter_min: 5 }, { chapter: 0, spoilerMode: 'my-chapter' })).toBe(
      'shown',
    );
  });

  it('shows level 2 up to the chosen chapter and holds the rest until then', () => {
    expect(classifyFactVisibility({ spoiler: 2, chapter_min: 2 }, MY_CHAPTER)).toBe('shown');
    expect(classifyFactVisibility({ spoiler: 2, chapter_min: 3 }, MY_CHAPTER)).toBe('until-chapter');
  });

  it('shows level 2 in the show-everything mode and after the story', () => {
    expect(classifyFactVisibility({ spoiler: 2, chapter_min: 5 }, { chapter: 1, spoilerMode: 'all' })).toBe('shown');
    expect(classifyFactVisibility({ spoiler: 2, chapter_min: 5 }, { chapter: 'done', spoilerMode: 'my-chapter' })).toBe(
      'shown',
    );
  });

  it('keeps level 3 closed in every mode', () => {
    expect(classifyFactVisibility({ spoiler: 3, chapter_min: 1 }, { chapter: 'done', spoilerMode: 'all' })).toBe(
      'ending',
    );
  });
});
