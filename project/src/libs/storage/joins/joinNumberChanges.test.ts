import { describe, expect, it } from 'vitest';

import { joinNumberChanges } from './joinNumberChanges';

const add = (base: number, own: number, other: number) => other + own - base;

describe('joinNumberChanges', () => {
  it('takes the other device at its word for an id not touched here', () => {
    const keepOwn = (_base: number, own: number) => own;
    expect(joinNumberChanges({ cards: 1 }, { cards: 1 }, { cards: 5, murals: 2 }, keepOwn)).toEqual({
      cards: 5,
      murals: 2,
    });
  });

  it('joins an id changed on both', () => {
    expect(joinNumberChanges({ cards: 1 }, { cards: 2 }, { cards: 5 }, add)).toEqual({ cards: 6 });
  });

  it('leaves out an id that comes to nothing', () => {
    expect(joinNumberChanges({ cards: 1 }, {}, { cards: 1, murals: 2 }, add)).toEqual({ murals: 2 });
  });
});
