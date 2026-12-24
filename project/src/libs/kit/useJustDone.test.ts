import { renderHook } from '@testing-library/react';
import { expect, it } from 'vitest';

import { useJustDone } from './useJustDone';

it('celebrates only what the player finished on this screen', () => {
  const { result, rerender } = renderHook(({ isDone }) => useJustDone(isDone), {
    initialProps: { isDone: null as boolean | null },
  });
  // Read from the storage as done long ago.
  rerender({ isDone: true });
  expect(result.current).toBe(false);
  rerender({ isDone: false });
  expect(result.current).toBe(false);
  rerender({ isDone: true });
  expect(result.current).toBe(true);
  rerender({ isDone: false });
  expect(result.current).toBe(false);
});
