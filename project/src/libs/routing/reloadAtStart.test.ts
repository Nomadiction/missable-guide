import { describe, expect, it, vi } from 'vitest';

import { reloadAtStart } from './reloadAtStart';

describe('reloadAtStart', () => {
  it('reloads the page on the guide start, even from the start itself', () => {
    const location = { hash: '#/', reload: vi.fn() };
    reloadAtStart(location);
    expect(location.hash).toBe('/');
    expect(location.reload).toHaveBeenCalledOnce();
  });
});
