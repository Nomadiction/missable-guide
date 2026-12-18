import { hapticFeedback } from '@tma.js/sdk-react';
import { describe, expect, it, vi } from 'vitest';

import { tapFeedback } from './tapFeedback';

vi.mock('@tma.js/sdk-react', () => ({
  hapticFeedback: { selectionChanged: Object.assign(vi.fn(), { isAvailable: vi.fn() }) },
}));

const selectionChanged = vi.mocked(hapticFeedback.selectionChanged);
const isAvailable = vi.mocked(hapticFeedback.selectionChanged.isAvailable);

describe('tapFeedback', () => {
  it('ticks once where the client has haptics', () => {
    isAvailable.mockReturnValue(true);
    tapFeedback();
    expect(selectionChanged).toHaveBeenCalledTimes(1);
  });

  it('does nothing outside Telegram or without haptics', () => {
    selectionChanged.mockClear();
    isAvailable.mockReturnValue(false);
    tapFeedback();
    expect(selectionChanged).not.toHaveBeenCalled();
  });
});
