import { afterEach, describe, expect, it } from 'vitest';

import { createBrowserStorage } from './createBrowserStorage';
import { StaleCopyError } from './StaleCopyError';

describe('createBrowserStorage', () => {
  afterEach(() => localStorage.clear());

  it('refuses to save over what another tab stored, until it is read again', async () => {
    const tab = createBrowserStorage(localStorage);
    await tab.getItem('marks');
    localStorage.setItem('marks', 'from the other tab');
    await expect(tab.setItem('marks', 'from this tab')).rejects.toThrow(StaleCopyError);
    expect(await tab.getItem('marks')).toBe('from the other tab');
    await tab.setItem('marks', 'from both');
    expect(localStorage.getItem('marks')).toBe('from both');
  });

  it('keeps values for the time of the page in a browser that blocks its storage', async () => {
    const storage = createBrowserStorage(null);
    expect(await storage.getItem('settings')).toBeNull();
    await storage.setItem('settings', 'answers');
    expect(await storage.getItem('settings')).toBe('answers');
  });
});
