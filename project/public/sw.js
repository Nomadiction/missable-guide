// Keeps the guide readable without a network once it has been opened. The page and the bundle manifest go to the
// network first and fall back to the copy kept here; files with a content hash in their name never change, so the
// kept copy answers them first. After every fresh manifest the worker keeps all files it names and drops the ones it
// no longer names, so the cache holds one release, not every release since the first visit.
const CACHE_NAME = 'guide-v1';
const ASSETS_FOLDER = 'assets/';
const BUNDLE_FOLDER = 'bundle/';
const MANIFEST_FILE = `${BUNDLE_FOLDER}manifest.json`;
const SCRIPT_OR_STYLE = /\.(?:js|css)$/;
// A weak connection waits this long for a fresh page before the kept one is shown.
const PAGE_TIMEOUT_MS = 4000;

self.addEventListener('install', () => {
  void self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => name !== CACHE_NAME).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

// The first visit loads the page and the bundle before this worker runs, so the page asks for them to be kept.
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'cache') {
    event.waitUntil(Promise.allSettled([keepPage(), refreshManifest()]));
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !isOwnUrl(request.url)) {
    return;
  }
  if (request.mode === 'navigate') {
    respondAndKeepWorking(event, fetchPage(request));
  } else if (request.url === toScopeUrl(MANIFEST_FILE)) {
    respondAndKeepWorking(event, fetchManifest(request));
  } else if (isHashedFile(request.url)) {
    event.respondWith(fetchCacheFirst(request));
  }
});

// The page gets its answer as soon as there is one, and the worker stays alive until the copies are kept.
function respondAndKeepWorking(event, work) {
  event.respondWith(work.then(({ response }) => response));
  event.waitUntil(work.then(({ background }) => background).catch(() => undefined));
}

function toScopeUrl(path) {
  return new URL(path, self.registration.scope).href;
}

function isOwnUrl(url) {
  return new URL(url).origin === self.location.origin;
}

function isHashedFile(url) {
  return url.startsWith(toScopeUrl(ASSETS_FOLDER)) || url.startsWith(toScopeUrl(BUNDLE_FOLDER));
}

// One key for the page whatever query Telegram adds, so the newest page is the one kept, not an old deep link.
async function fetchPage(request) {
  const cache = await caches.open(CACHE_NAME);
  const kept = await cache.match(self.registration.scope);
  const fresh = fetch(request);
  if (!kept) {
    const response = await fresh;
    return { response, background: response.ok ? keepPageCopy(cache, response.clone(), true) : undefined };
  }
  // A failed answer counts as no answer: the kept page is better than an error page.
  const late = new Promise((resolve) => setTimeout(() => resolve(null), PAGE_TIMEOUT_MS));
  const quick = await Promise.race([fresh.then((response) => (response.ok ? response : null)).catch(() => null), late]);
  if (quick) {
    return { response: quick, background: keepPageCopy(cache, quick.clone(), true) };
  }
  // The kept page is on screen and still needs its own scripts, so a late fresh page is kept for next time only.
  const background = fresh
    .then((response) => (response.ok ? keepPageCopy(cache, response, false) : undefined))
    .catch(() => undefined);
  return { response: kept, background };
}

// A shown page fetches its own scripts through this worker, so only the old ones are dropped. A page kept for later
// gets its scripts now: offline, the next opening would find the page without them and stay blank.
async function keepPageCopy(cache, response, shown) {
  const page = await response.clone().text();
  await cache.put(self.registration.scope, response);
  if (shown) {
    await dropOldAssets(cache, page);
  } else {
    await Promise.allSettled(listLinkedAssets(page).map((url) => cache.add(url)));
  }
}

// The page and the scripts and styles it links, which the first visit loaded past this worker.
async function keepPage() {
  const cache = await caches.open(CACHE_NAME);
  const response = await fetch(self.registration.scope);
  if (response.ok) {
    await keepPageCopy(cache, response, false);
  }
}

function listLinkedAssets(page) {
  return [...new Set([...page.matchAll(/assets\/[\w.-]+/g)].map((match) => toScopeUrl(match[0])))];
}

// The fresh manifest goes to the page at once; keeping the files it names (about 2 MB) goes on behind it.
// A failed answer counts as no answer here too, when a kept manifest can stand in for it.
async function fetchManifest(request) {
  const kept = () => caches.open(CACHE_NAME).then((cache) => cache.match(toScopeUrl(MANIFEST_FILE)));
  try {
    const response = await fetch(request);
    if (response.ok) {
      return { response, background: keepRelease(response.clone()) };
    }
    return { response: (await kept()) ?? response, background: undefined };
  } catch (error) {
    const copy = await kept();
    if (copy) {
      return { response: copy, background: undefined };
    }
    throw error;
  }
}

async function refreshManifest() {
  const response = await fetch(toScopeUrl(MANIFEST_FILE), { cache: 'no-cache' });
  if (response.ok) {
    await keepRelease(response);
  }
}

// Keeps the manifest and every file it names, both languages included, so a switch of language works offline too.
// One release is kept at a time: the page's own request and the refresh it asks for share one download.
let keepingRelease = null;

function keepRelease(response) {
  // The second waits for the first and then finds its files kept; a failed first does not stop the second.
  keepingRelease = (keepingRelease ?? Promise.resolve()).catch(() => undefined).then(() => keepReleaseFiles(response));
  return keepingRelease;
}

async function keepReleaseFiles(response) {
  const cache = await caches.open(CACHE_NAME);
  const manifest = await response.clone().json();
  const wanted = new Set(listBundleFiles(manifest).map((name) => toScopeUrl(`${BUNDLE_FOLDER}${name}`)));
  await cache.put(toScopeUrl(MANIFEST_FILE), response);
  const keptUrls = new Set((await cache.keys()).map((request) => request.url));
  await Promise.allSettled([...wanted].filter((url) => !keptUrls.has(url)).map((url) => cache.add(url)));
  await dropUnlisted(cache, BUNDLE_FOLDER, (url) => wanted.has(url) || url === toScopeUrl(MANIFEST_FILE));
}

// File names sit as strings under files, sources and maps of the manifest, at any depth.
function listBundleFiles(manifest) {
  const names = [];
  const visit = (value) => {
    if (typeof value === 'string') {
      names.push(value);
    } else if (value && typeof value === 'object') {
      Object.values(value).forEach(visit);
    }
  };
  [manifest.files, manifest.sources, manifest.maps].forEach(visit);
  return names;
}

// Pictures are named only inside the scripts, so they are never dropped here; they change rarely and weigh little.
async function dropOldAssets(cache, page) {
  const linked = new Set(listLinkedAssets(page));
  await dropUnlisted(cache, ASSETS_FOLDER, (url) => linked.has(url) || !SCRIPT_OR_STYLE.test(url));
}

async function dropUnlisted(cache, folder, isListed) {
  const old = (await cache.keys()).filter((request) => request.url.startsWith(toScopeUrl(folder)));
  await Promise.all(old.filter((request) => !isListed(request.url)).map((request) => cache.delete(request)));
}

// Module scripts go with an Origin header and the server may answer "Vary: Origin", so a copy kept without that
// header would never match; a file with a hash in its name is the same for every origin.
async function fetchCacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const kept = await cache.match(request, { ignoreVary: true });
  if (kept) {
    return kept;
  }
  const response = await fetch(request);
  if (response.ok) {
    await cache.put(request, response.clone());
  }
  return response;
}
