import { describe, expect, it, vi } from 'vitest';

import { registerOfflineCache } from './registerOfflineCache';

function buildContainer(register: () => Promise<unknown>) {
  const postMessage = vi.fn();
  const container = {
    register: vi.fn(register),
    ready: Promise.resolve({ active: { postMessage } }),
  } as unknown as ServiceWorkerContainer;
  return { container, postMessage };
}

describe('registerOfflineCache', () => {
  it('asks the worker to keep the page and the bundle once it is ready', async () => {
    const { container, postMessage } = buildContainer(() => Promise.resolve({}));
    await registerOfflineCache(container);
    expect(container.register).toHaveBeenCalledWith('./sw.js');
    expect(postMessage).toHaveBeenCalledWith({ type: 'cache' });
  });

  it('leaves the page working when the client refuses the worker', async () => {
    const { container, postMessage } = buildContainer(() => Promise.reject(new Error('not supported')));
    await expect(registerOfflineCache(container)).resolves.toBeUndefined();
    expect(postMessage).not.toHaveBeenCalled();
  });

  it('does nothing in a client without service workers', async () => {
    await expect(registerOfflineCache(undefined)).resolves.toBeUndefined();
  });
});
