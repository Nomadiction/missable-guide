const WORKER_FILE = './sw.js';

// Starts the worker that keeps the guide readable offline (public/sw.js) and asks it to keep the page and the whole
// bundle at once, since the first visit loaded them before the worker could see the requests. A client without
// service workers just stays online-only.
export async function registerOfflineCache(container: ServiceWorkerContainer | undefined): Promise<void> {
  if (!container) {
    return;
  }
  try {
    await container.register(WORKER_FILE);
    const registration = await container.ready;
    registration.active?.postMessage({ type: 'cache' });
  } catch {
    // Offline reading is a convenience: a refused worker must not break the page.
  }
}
