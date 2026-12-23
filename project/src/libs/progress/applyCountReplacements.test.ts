import { describe, expect, it } from 'vitest';

import { applyCountReplacements } from './applyCountReplacements';

describe('applyCountReplacements', () => {
  it('moves the count of a renamed collection to its new id', () => {
    const replacements = [{ kind: 'collectibles', old: 'cards', new: 'playing-cards' }];
    expect(applyCountReplacements({ cards: 12, flamingos: 3 }, 'collectibles', replacements)).toEqual({
      flamingos: 3,
      'playing-cards': 12,
    });
  });

  it('keeps a count the player already made under the new id', () => {
    const replacements = [{ kind: 'collectibles', old: 'cards', new: 'playing-cards' }];
    expect(applyCountReplacements({ cards: 12, 'playing-cards': 20 }, 'collectibles', replacements)).toEqual({
      'playing-cards': 20,
    });
  });

  it('changes nothing for replacements of other kinds or of ids without a count', () => {
    const replacements = [
      { kind: 'missions', old: 'cards', new: 'deck' },
      { kind: 'collectibles', old: 'murals', new: 'street-art' },
    ];
    const counts = { cards: 12 };
    expect(applyCountReplacements(counts, 'collectibles', replacements)).toBe(counts);
  });
});
