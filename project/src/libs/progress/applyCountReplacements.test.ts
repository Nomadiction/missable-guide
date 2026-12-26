import { describe, expect, it } from 'vitest';

import { applyCountReplacements } from './applyCountReplacements';

describe('applyCountReplacements', () => {
  it('moves the count of a renamed collection to its new id', () => {
    const replacements = [{ kind: 'collectibles', old: 'cards', new: 'playing-cards' }];
    expect(applyCountReplacements({ cards: 12, flamingos: 3 }, 'collectibles', replacements, Math.max)).toEqual({
      flamingos: 3,
      'playing-cards': 12,
    });
  });

  it.each([
    ['the larger count', { cards: 12, 'playing-cards': 20 }, 20],
    ['the moved count when it is the larger one', { cards: 12, 'playing-cards': 1 }, 12],
  ])('keeps %s of an id marked under both names', (_, counts, kept) => {
    const replacements = [{ kind: 'collectibles', old: 'cards', new: 'playing-cards' }];
    expect(applyCountReplacements(counts, 'collectibles', replacements, Math.max)).toEqual({ 'playing-cards': kept });
  });

  it('changes nothing for replacements of other kinds or of ids without a count', () => {
    const replacements = [
      { kind: 'missions', old: 'cards', new: 'deck' },
      { kind: 'collectibles', old: 'murals', new: 'street-art' },
    ];
    const counts = { cards: 12 };
    expect(applyCountReplacements(counts, 'collectibles', replacements, Math.max)).toBe(counts);
  });
});
