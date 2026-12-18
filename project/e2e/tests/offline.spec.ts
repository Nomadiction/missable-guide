import { expect, test, type Page } from '@playwright/test';

import { buildStoredSettings, SETTINGS_KEY } from './storedSettings';

const CACHE_NAME = 'guide-v1';
const CHAPTER_HEADING = { level: 1, name: /^Глава 2/ } as const;

function hasKept(page: Page, ending: string): Promise<boolean> {
  return page.evaluate(
    async ({ name, part }) => {
      const keys = await (await caches.open(name)).keys();
      return keys.some((request) => request.url.includes(part));
    },
    { name: CACHE_NAME, part: ending },
  );
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), {
    key: SETTINGS_KEY,
    value: buildStoredSettings('ru', 2, 'my-chapter'),
  });
  await page.goto('./#/chapter/2');
  await expect(page.getByRole('heading', CHAPTER_HEADING)).toBeVisible();
  // Both languages are kept, so a switch of language works offline too.
  await expect.poll(() => hasKept(page, '/bundle/data.ru.')).toBe(true);
  await expect.poll(() => hasKept(page, '/bundle/data.en.')).toBe(true);
});

test('the guide opens without a network right after the first visit', async ({ page, context }) => {
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', CHAPTER_HEADING)).toBeVisible();
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Темы' }).click();
  await expect(page.getByRole('link', { name: /Управление и настройки/ })).toBeVisible();
  await context.setOffline(false);
});

test('online, a fresh manifest wins over the kept one and drops the files of an older release', async ({ page }) => {
  await page.evaluate(async (name) => {
    const cache = await caches.open(name);
    await cache.put(new URL('bundle/data.ru.old.json', location.href).href, new Response('{}'));
    const manifest = (await cache.keys()).find((request) => request.url.endsWith('/bundle/manifest.json'));
    if (manifest) {
      await cache.put(manifest, new Response('{"stale":true}', { headers: { 'Content-Type': 'application/json' } }));
    }
  }, CACHE_NAME);
  await page.reload();
  await expect(page.getByRole('heading', CHAPTER_HEADING)).toBeVisible();
  await expect.poll(() => hasKept(page, '/bundle/data.ru.old.json')).toBe(false);
});

test('a fresh page drops the scripts it no longer links and keeps the pictures', async ({ page }) => {
  await page.evaluate(async (name) => {
    const cache = await caches.open(name);
    await cache.put(new URL('assets/old-0000.js', location.href).href, new Response(''));
    await cache.put(new URL('assets/money-0000.webp', location.href).href, new Response(''));
  }, CACHE_NAME);
  await page.reload();
  await expect(page.getByRole('heading', CHAPTER_HEADING)).toBeVisible();
  await expect.poll(() => hasKept(page, '/assets/old-0000.js')).toBe(false);
  expect(await hasKept(page, '/assets/money-0000.webp')).toBe(true);
});

test('a new release opens while the other language is still on its way', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'WebKit does not route requests made by a service worker');
  await page.evaluate(async (name) => {
    const cache = await caches.open(name);
    const english = (await cache.keys()).find((request) => request.url.includes('/bundle/data.en.'));
    if (english) {
      await cache.delete(english);
    }
  }, CACHE_NAME);
  // The English file never answers, as on a connection that stalls.
  await context.route('**/bundle/data.en.*', () => undefined);
  await page.reload();
  await expect(page.getByRole('heading', CHAPTER_HEADING)).toBeVisible();
});

for (const path of ['#/map/vice-city', '#/settings/sources']) {
  test(`connection lost mid-session, ${path} opens from the kept files`, async ({ page, context }) => {
    // Every bundle file is kept on the first visit, the files of these screens included.
    await expect
      .poll(() => hasKept(page, path.includes('map') ? '/bundle/map.ru.vice-city.' : '/bundle/sources.'))
      .toBe(true);
    await context.setOffline(true);
    await page.evaluate((hash) => {
      location.hash = hash;
    }, path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('status', { name: /^Загружаем/ })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Повторить' })).toHaveCount(0);
    await context.setOffline(false);
  });
}

test('connection lost and the file never kept, the screen says so and offers a retry', async ({ page, context }) => {
  await expect.poll(() => hasKept(page, '/bundle/map.ru.kelly.')).toBe(true);
  await page.evaluate(async (name) => {
    const cache = await caches.open(name);
    const kelly = (await cache.keys()).find((request) => request.url.includes('/bundle/map.ru.kelly.'));
    if (kelly) {
      await cache.delete(kelly);
    }
  }, CACHE_NAME);
  await context.setOffline(true);
  await page.evaluate(() => {
    location.hash = '#/map/kelly';
  });
  await expect(page.getByRole('button', { name: 'Повторить' })).toBeVisible();
  await context.setOffline(false);
});
