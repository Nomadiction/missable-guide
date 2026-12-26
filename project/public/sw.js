// Keeps the guide readable without a network once it has been opened. The page and the bundle manifest go to the
// network first and fall back to the copy kept here. Files with a content hash in their name never change, so the
// kept copy answers them first. A fresh page or manifest replaces the kept one only once every file it names is kept, so
// offline each of them opens. The two are replaced apart, so a page may meet the data of the release before its own:
// a field new in the data must be optional for the page.
const CACHE_NAME = 'guide-v1';
// Other sites of the same owner share the address and so the list of caches.
const OLD_CACHE_NAME = /^guide-v\d+$/;
const ASSETS_FOLDER = 'assets/';
const BUNDLE_FOLDER = 'bundle/';
const MANIFEST_FILE = `${BUNDLE_FOLDER}manifest.json`;
const SCRIPT_OR_STYLE = /\.(?:js|css)$/;
// A weak connection waits this long for a fresh page or manifest before the kept one is used.
const FRESH_TIMEOUT_MS = 4000;

self.addEventListener('install', () => {
  void self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => names.filter((name) => OLD_CACHE_NAME.test(name) && name !== CACHE_NAME))
      .then((names) => Promise.all(names.map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

// The first visit loads the page and the bundle before this worker runs, so the page asks for them to be kept.
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'cache') {
    event.waitUntil(
      Promise.allSettled([
        keepForLater(self.registration.scope, keepPage),
        keepForLater(toScopeUrl(MANIFEST_FILE), keepRelease),
      ]),
    );
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !isOwnUrl(request.url)) {
    return;
  }
  if (request.mode === 'navigate') {
    // One key for the page whatever query Telegram adds, so an old deep link never stays beside the newest page.
    respondAndKeepWorking(event, fetchFreshFirst(request, self.registration.scope, keepPage));
  } else if (request.url === toScopeUrl(MANIFEST_FILE)) {
    respondAndKeepWorking(event, fetchFreshFirst(request, request.url, keepRelease));
  } else if (isHashedFile(request.url)) {
    respondAndKeepWorking(event, fetchCacheFirst(request));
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

// The network answers first and the kept copy stands in for it. `keep` stores a fresh answer behind the page's back:
// its second argument says whether the page got that answer or lives on the kept copy and still needs its files.
async function fetchFreshFirst(request, keptUrl, keep) {
  const cache = await caches.open(CACHE_NAME);
  const kept = await cache.match(keptUrl);
  const fresh = fetch(request);
  if (!kept) {
    const response = await fresh;
    return { response, background: response.ok ? keep(cache, response.clone(), true) : undefined };
  }
  // A failed answer counts as no answer: the kept copy is better than an error.
  const late = new Promise((resolve) => setTimeout(() => resolve(null), FRESH_TIMEOUT_MS));
  const quick = await Promise.race([fresh.then((response) => (response.ok ? response : null)).catch(() => null), late]);
  if (quick) {
    return { response: quick, background: keep(cache, quick.clone(), true) };
  }
  const background = fresh
    .then((response) => (response.ok ? keep(cache, response, false) : undefined))
    .catch(() => undefined);
  return { response: kept, background };
}

// What the first visit loaded past this worker. Which copy the page lives on is unknown here, so nothing is dropped.
async function keepForLater(url, keep) {
  const cache = await caches.open(CACHE_NAME);
  const response = await fetch(url, { cache: 'no-cache' });
  if (response.ok) {
    await keep(cache, response, false);
  }
}

// The page goes in after the scripts and styles it links: offline, a page without them would stay blank.
async function keepPage(cache, response, shown) {
  const page = await response.clone().text();
  const linked = listLinkedAssets(page);
  const isWhole = await keepFiles(cache, linked);
  if ((await replaceCopy(cache, self.registration.scope, response, isWhole)) && shown) {
    await dropOldAssets(cache, linked);
  }
}

function listLinkedAssets(page) {
  return [...new Set([...page.matchAll(/assets\/[\w.-]+/g)].map((match) => toScopeUrl(match[0])))];
}

// Keeps the manifest and every file it names, both languages included, so a switch of language works offline too.
// One release is kept at a time: the page's own request and the refresh it asks for share one download.
let keepingRelease = null;

function keepRelease(cache, response, shown) {
  // The second waits for the first and then finds its files kept. A failed first does not stop the second.
  keepingRelease = (keepingRelease ?? Promise.resolve())
    .catch(() => undefined)
    .then(() => keepReleaseFiles(cache, response, shown));
  return keepingRelease;
}

async function keepReleaseFiles(cache, response, shown) {
  const manifestUrl = toScopeUrl(MANIFEST_FILE);
  const manifest = await response.clone().json();
  const wanted = listBundleFiles(manifest).map((name) => toScopeUrl(`${BUNDLE_FOLDER}${name}`));
  const isWhole = await keepFiles(cache, wanted);
  if ((await replaceCopy(cache, manifestUrl, response, isWhole)) && shown) {
    const listed = new Set([...wanted, manifestUrl]);
    await dropUnlisted(cache, BUNDLE_FOLDER, (url) => listed.has(url));
  }
}

// Keeps the files that are not kept yet and says whether all of them are.
async function keepFiles(cache, urls) {
  const keptUrls = new Set((await cache.keys()).map((request) => request.url));
  const results = await Promise.allSettled(urls.filter((url) => !keptUrls.has(url)).map((url) => cache.add(url)));
  return results.every(({ status }) => status === 'fulfilled');
}

// Stores a page or a manifest and says whether every file it names is kept. An older copy still has all its files, so
// it is better than a new one with some missing. With no older copy, some of the files are better than none.
async function replaceCopy(cache, url, response, isWhole) {
  if (isWhole || !(await cache.match(url))) {
    await cache.put(url, response);
  }
  return isWhole;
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

// Pictures are named only inside the scripts, so they are never dropped here. They change rarely and weigh little.
async function dropOldAssets(cache, linked) {
  await dropUnlisted(cache, ASSETS_FOLDER, (url) => linked.includes(url) || !SCRIPT_OR_STYLE.test(url));
}

async function dropUnlisted(cache, folder, isListed) {
  const old = (await cache.keys()).filter((request) => request.url.startsWith(toScopeUrl(folder)));
  await Promise.all(old.filter((request) => !isListed(request.url)).map((request) => cache.delete(request)));
}

// Module scripts go with an Origin header and the server may answer "Vary: Origin", so a copy kept without that
// header would never match. A file with a hash in its name is the same for every origin.
async function fetchCacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const kept = await cache.match(request, { ignoreVary: true });
  if (kept) {
    return { response: kept };
  }
  const response = await fetch(request);
  // Stored behind the page's back: on a weak network a large file arrives for long after its answer has begun.
  return { response, background: response.ok ? cache.put(request, response.clone()) : undefined };
}
