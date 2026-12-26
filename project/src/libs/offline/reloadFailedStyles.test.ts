import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { reloadFailedStyles } from './reloadFailedStyles';

const LOADED_SHEET = { cssRules: [{}] };
// What a browser leaves in place of a file the network dropped.
const EMPTY_SHEET = { cssRules: [] };

// jsdom loads no styles, so a link here has a sheet only when the test gives it one.
function addLink(page: Document, isLoaded: boolean): HTMLLinkElement {
  const link = page.createElement('link');
  link.rel = 'stylesheet';
  link.href = 'https://example.test/app.css';
  Object.defineProperty(link, 'sheet', { value: isLoaded ? LOADED_SHEET : EMPTY_SHEET });
  page.head.append(link);
  return link;
}

const readLink = (page: Document) => page.querySelector('link') as HTMLLinkElement;

describe('reloadFailedStyles', () => {
  let page: Document;

  beforeEach(() => {
    vi.useFakeTimers();
    page = document.implementation.createHTMLDocument();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('leaves a file that arrived alone', async () => {
    const link = addLink(page, true);
    await reloadFailedStyles(page);
    expect(readLink(page)).toBe(link);
  });

  it('asks again for a file that did not arrive and waits for it', async () => {
    const link = addLink(page, false);
    const onReady = vi.fn();
    void reloadFailedStyles(page).then(onReady);
    const copy = readLink(page);
    expect(copy).not.toBe(link);
    expect(copy.href).toBe(link.href);
    await vi.advanceTimersByTimeAsync(4000);
    expect(onReady).not.toHaveBeenCalled();
    Object.defineProperty(copy, 'sheet', { value: LOADED_SHEET });
    copy.dispatchEvent(new Event('load'));
    await vi.advanceTimersByTimeAsync(0);
    expect(onReady).toHaveBeenCalled();
  });

  it('does not hold the page for a request that stays silent, and leaves the request on its way', async () => {
    addLink(page, false);
    const onReady = vi.fn();
    void reloadFailedStyles(page).then(onReady);
    const copy = readLink(page);
    await vi.advanceTimersByTimeAsync(5000);
    expect(onReady).toHaveBeenCalled();
    expect(readLink(page)).toBe(copy);
  });

  it('gives up after three tries, so the page still opens', async () => {
    addLink(page, false);
    const onReady = vi.fn();
    void reloadFailedStyles(page).then(onReady);
    for (let attempt = 0; attempt < 3; attempt += 1) {
      expect(onReady).not.toHaveBeenCalled();
      readLink(page).dispatchEvent(new Event('error'));
      await vi.advanceTimersByTimeAsync(1000);
    }
    expect(onReady).toHaveBeenCalled();
  });
});
