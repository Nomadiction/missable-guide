import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const SITE = 'https://guide.test/app/';
const FRESH_TIMEOUT_MS = 4000;
const WORKER_CODE = readFileSync('public/sw.js', 'utf8');

type Listener = (event: Record<string, unknown>) => void;
type Network = (path: string) => Promise<Response>;

const answer = (body: string) => Promise.resolve(new Response(body));
const dropConnection = () => Promise.reject(new TypeError('no connection'));
const neverAnswer = () => new Promise<never>(() => {});

// A site where every file carries the name of its release.
function publish(release: string): Network {
  return (path) => {
    if (path === '') {
      return answer(`<script src="./assets/index-${release}.js"></script>`);
    }
    if (path === 'bundle/manifest.json') {
      return answer(JSON.stringify({ files: { ru: `data.${release}.json` }, sources: `sources.${release}.json` }));
    }
    return answer(path);
  };
}

// The worker from public/sw.js over a cache in memory and a network the test sets.
function startWorker() {
  const files = new Map<string, Response>();
  const listeners = new Map<string, Listener>();
  // While the cache is slow, what the page asked for is still being stored, as a large file on a weak network is.
  const site = { network: publish('old'), isCacheSlow: false };
  const cacheNames = ['guide-v0', 'guide-v1', 'other-site'];
  const toUrl = (request: string | { url: string }) => (typeof request === 'string' ? request : request.url);
  const load = (request: string | { url: string }) => site.network(toUrl(request).slice(SITE.length));
  const cache = {
    match: async (request: string | { url: string }) => files.get(toUrl(request))?.clone(),
    put: async (request: string | { url: string }, response: Response) =>
      site.isCacheSlow ? neverAnswer() : void files.set(toUrl(request), response),
    add: async (url: string) => void files.set(url, await load(url)),
    keys: async () => [...files.keys()].map((url) => ({ url })),
    delete: async (request: { url: string }) => files.delete(request.url),
  };
  runInNewContext(WORKER_CODE, {
    self: {
      addEventListener: (type: string, listener: Listener) => listeners.set(type, listener),
      registration: { scope: SITE },
      location: { origin: new URL(SITE).origin },
      clients: { claim: () => undefined },
    },
    caches: {
      open: async () => cache,
      keys: async () => [...cacheNames],
      delete: async (name: string) => void cacheNames.splice(cacheNames.indexOf(name), 1),
    },
    fetch: load,
    setTimeout,
    URL,
  });
  // The answer for the page, and the end of the work the worker does behind it.
  const request = (path: string) => {
    let response: Promise<Response> | undefined;
    const work: Promise<unknown>[] = [];
    listeners.get('fetch')?.({
      request: { url: SITE + path, method: 'GET', mode: path === '' ? 'navigate' : 'cors' },
      respondWith: (given: Promise<Response>) => (response = given),
      waitUntil: (added: Promise<unknown>) => work.push(added),
    });
    return { text: async () => (await response)?.text(), finish: () => Promise.all(work) };
  };
  const dispatch = async (type: string, fields = {}) => {
    const work: Promise<unknown>[] = [];
    listeners.get(type)?.({ ...fields, waitUntil: (added: Promise<unknown>) => work.push(added) });
    await Promise.all(work);
  };
  const listKept = () => [...files.keys()].map((url) => url.slice(SITE.length)).sort();
  return { site, request, dispatch, listKept, cacheNames };
}

async function visit(worker: ReturnType<typeof startWorker>) {
  for (const path of ['', 'bundle/manifest.json']) {
    await worker.request(path).finish();
  }
}

const OLD_RELEASE = [
  '',
  'assets/index-old.js',
  'bundle/data.old.json',
  'bundle/manifest.json',
  'bundle/sources.old.json',
];

describe('the service worker', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('replaces the kept release by a new one', async () => {
    const worker = startWorker();
    await visit(worker);
    expect(worker.listKept()).toEqual(OLD_RELEASE);
    worker.site.network = publish('new');
    await visit(worker);
    expect(worker.listKept()).toEqual(OLD_RELEASE.map((path) => path.replace('old', 'new')));
  });

  it.each(['bundle/data.new.json', 'assets/index-new.js'])(
    'opens the old release offline when %s of the new one did not arrive',
    async (missing) => {
      const worker = startWorker();
      await visit(worker);
      worker.site.network = (path) => (path === missing ? dropConnection() : publish('new')(path));
      await visit(worker);
      worker.site.network = dropConnection;
      const page = (await worker.request('').text()) ?? '';
      const manifest = (await worker.request('bundle/manifest.json').text()) ?? '';
      const named = [...page.matchAll(/assets\/[\w.-]+/g), ...manifest.matchAll(/\w+\.\w+\.json/g)].map(([name]) =>
        name.startsWith('assets/') ? name : `bundle/${name}`,
      );
      expect(named).toHaveLength(3);
      for (const path of named) {
        await expect(worker.request(path).text()).resolves.toBe(path);
      }
    },
  );

  it.each(['', 'bundle/manifest.json'])('answers "%s" from the copy when the network stays silent', async (path) => {
    const worker = startWorker();
    await visit(worker);
    worker.site.network = neverAnswer;
    const text = worker.request(path).text();
    await vi.advanceTimersByTimeAsync(FRESH_TIMEOUT_MS);
    expect(await text).toContain('old');
  });

  it('keeps the files of the release on screen when the new manifest comes too late to be shown', async () => {
    const worker = startWorker();
    await visit(worker);
    let arrive = () => {};
    worker.site.network = (path) =>
      path === 'bundle/manifest.json'
        ? new Promise((resolve) => (arrive = () => resolve(publish('new')(path))))
        : publish('new')(path);
    const manifest = worker.request('bundle/manifest.json');
    const text = manifest.text();
    await vi.advanceTimersByTimeAsync(FRESH_TIMEOUT_MS);
    expect(await text).toContain('data.old.json');
    arrive();
    await manifest.finish();
    expect(worker.listKept()).toEqual(expect.arrayContaining(['bundle/data.old.json', 'bundle/data.new.json']));
  });

  it('gives the page a file as soon as it starts to arrive, before all of it is kept', async () => {
    const worker = startWorker();
    worker.site.isCacheSlow = true;
    await expect(worker.request('bundle/data.old.json').text()).resolves.toBe('bundle/data.old.json');
  });

  it('keeps a file the page asked for', async () => {
    const worker = startWorker();
    await worker.request('bundle/data.old.json').finish();
    expect(worker.listKept()).toEqual(['bundle/data.old.json']);
  });

  it('keeps the page and the release asked for by the first visit', async () => {
    const worker = startWorker();
    await worker.dispatch('message', { data: { type: 'cache' } });
    expect(worker.listKept()).toEqual(OLD_RELEASE);
  });

  it('deletes only its own older caches', async () => {
    const worker = startWorker();
    await worker.dispatch('activate');
    expect(worker.cacheNames).toEqual(['guide-v1', 'other-site']);
  });
});
