import { afterEach, describe, expect, it, vi } from 'vitest';

import { requestBundleFile } from './requestBundleFile';

const { signal } = new AbortController();

describe('requestBundleFile', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('fails when the server stays silent, so the screen can offer a retry', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', () => new Promise(() => {}));
    const outcome = expect(requestBundleFile('manifest.json', signal)).rejects.toThrow('No answer');
    await vi.advanceTimersByTimeAsync(15_000);
    await outcome;
  });

  it('leaves no timer behind an answer', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', () => Promise.resolve(new Response('{}')));
    await requestBundleFile('manifest.json', signal);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('throws the status of a failed answer', async () => {
    vi.stubGlobal('fetch', () => Promise.resolve(new Response('', { status: 404 })));
    await expect(requestBundleFile('data.old.json', signal)).rejects.toMatchObject({ status: 404 });
  });
});
