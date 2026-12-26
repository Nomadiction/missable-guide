import { describe, expect, it } from 'vitest';

import { pickPartToSave } from './pickPartToSave';

const buildParts = (...parts: string[][]) => parts.map((ids) => new Map(ids.map((id) => [id, 1])));
const pick = (stored: string[][], next: string[][]) =>
  pickPartToSave(buildParts(...stored), buildParts(...next), new Set(next.keys()));

describe('pickPartToSave', () => {
  it('saves the part an id moves to before the one it leaves, whatever else each of them gains or loses', () => {
    expect(pick([['moving', 'kept'], ['gone']], [['kept', 'new', 'newer'], ['moving']])).toBe(1);
    expect(pick([['gone'], ['moving', 'kept']], [['moving'], ['kept', 'new', 'newer']])).toBe(0);
  });

  it('lets the old part go once the id stands in the new one', () => {
    expect(
      pick(
        [
          ['moving', 'kept'],
          ['moving', 'gone'],
        ],
        [['kept', 'new'], ['moving']],
      ),
    ).toBe(0);
  });

  it('saves a renamed id in its new part before the old name goes, however much the old part gains', () => {
    expect(
      pick(
        [['old-name', 'kept'], ['other']],
        [
          ['kept', 'new', 'newer'],
          ['other', 'new-name'],
        ],
      ),
    ).toBe(1);
  });
});
