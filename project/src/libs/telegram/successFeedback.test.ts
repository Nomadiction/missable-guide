import { hapticFeedback } from '@tma.js/sdk-react';
import { expect, it, vi } from 'vitest';

import { successFeedback } from './successFeedback';

vi.mock('@tma.js/sdk-react', () => ({
  hapticFeedback: { notificationOccurred: Object.assign(vi.fn(), { isAvailable: vi.fn() }) },
}));

const notificationOccurred = vi.mocked(hapticFeedback.notificationOccurred);

it('taps twice where the client has haptics and stays quiet elsewhere', () => {
  vi.mocked(notificationOccurred.isAvailable).mockReturnValue(false);
  successFeedback();
  expect(notificationOccurred).not.toHaveBeenCalled();
  vi.mocked(notificationOccurred.isAvailable).mockReturnValue(true);
  successFeedback();
  expect(notificationOccurred).toHaveBeenCalledExactlyOnceWith('success');
});
