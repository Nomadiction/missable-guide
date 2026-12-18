import { expect, test } from '@playwright/test';

import { buildStoredSettings, SETTINGS_KEY } from './storedSettings';

// Place ids from data/regions that have an official frame, so a file named off its id shows up here.
const PLACES_WITH_FRAMES = ['vice-city', 'leonida-keys', 'grassrivers', 'port-gellhorn', 'ambrosia', 'mount-kalaga'];

test('the map draws the tiles with our points, opens a point and a place, and filters by layer', async ({ page }) => {
  await page.goto('./#/welcome');
  await page.getByRole('button', { name: 'Начать' }).click();
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Карта' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Карта' })).toBeVisible();
  await expect(page.getByText(/GTA VI Map Tiles \(CC BY 4\.0\)/)).toBeVisible();
  // A tile Leaflet marks loaded came from public/tiles, so the copy and the address template are both right.
  await expect(page.locator('.leaflet-tile-loaded').first()).toBeVisible();
  await page.locator('.tile-map-dot').first().click();
  await expect(page.getByRole('list', { name: 'Выбранная точка' }).getByRole('article')).toBeVisible();
  await page.screenshot({ path: 'e2e/screenshots/10-map.png', fullPage: true });
  await page
    .getByRole('list', { name: 'Места' })
    .getByRole('link', { name: /Округ Vice-Dale/ })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: 'Округ Vice-Dale' })).toBeVisible();
  await page.getByRole('list', { name: 'Места' }).getByRole('link').first().click();
  await expect(page).toHaveURL(/#\/map\/[a-z-]+$/);
  await page.goto('./#/map/leonida-keys');
  await expect(page.getByRole('region', { name: 'Точки здесь' }).getByRole('article').first()).toBeVisible();
  await page.getByRole('radio', { name: 'Машины', exact: true }).click();
  await expect(page).toHaveURL(/layer=vehicle/);
  await page.screenshot({ path: 'e2e/screenshots/11-map-place.png', fullPage: true });
});

test.describe('without the tiles', () => {
  // WebKit does not route requests of a page a service worker controls, so the worker stays off for this check.
  test.use({ serviceWorkers: 'block' });

  test('the map gives way to the scheme of plates', async ({ page }) => {
    await page.route('**/tiles/**', (route) => route.abort());
    await page.goto('./#/welcome');
    await page.getByRole('button', { name: 'Начать' }).click();
    await page.goto('./#/map');
    await expect(page.getByText(/Схема своя и условная/)).toBeVisible();
    // The plates come from the bundle's own SVG, so a tap on one checks the scheme and the address together.
    await page.locator('[data-place="vice-dale"]').click();
    await expect(page.getByRole('heading', { level: 1, name: 'Округ Vice-Dale' })).toBeVisible();
  });
});

test('progress keeps a mark after the app is opened again', async ({ page }) => {
  await page.goto('./#/welcome');
  await page.getByRole('button', { name: 'Начать' }).click();
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Прогресс' }).click();
  const hundred = page.getByRole('list', { name: 'Для 100%' });
  await expect(hundred.getByRole('listitem').first()).toBeVisible();
  const meditations = page.getByRole('region', { name: 'Медитации' });
  await meditations.getByRole('button', { name: /^\+1 к счётчику/ }).click();
  await expect(meditations.getByRole('spinbutton')).toHaveValue('1');
  await page.screenshot({ path: 'e2e/screenshots/12-progress.png', fullPage: true });
  await page.reload();
  await expect(page.getByRole('region', { name: 'Медитации' }).getByRole('spinbutton')).toHaveValue('1');
});

test('progress fits a 320 px screen with the longest counter name', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#/welcome');
  await page.getByRole('button', { name: 'Начать' }).click();
  await page.goto('./#/progress');
  await expect(page.getByRole('spinbutton', { name: 'Достопримечательности' })).toBeVisible();
  // "Достопримечательности" is one long word: if its grid column cannot shrink, "+1" sits off the screen. The width is
  // clientWidth, as a phone browser widens innerWidth to fit wide content and would hide the overflow.
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  // The word must also wrap inside its own column instead of running under the number field.
  const label = page.locator('label', { hasText: 'Достопримечательности' });
  expect(await label.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0);
});

test('every place with an official frame shows the loaded picture with its credit', async ({ page }) => {
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), {
    key: SETTINGS_KEY,
    value: buildStoredSettings('ru', 'done', 'all'),
  });
  for (const placeId of PLACES_WITH_FRAMES) {
    await page.goto(`./#/map/${placeId}`);
    const frame = page.locator('figure').filter({ hasText: 'Официальный кадр, © Rockstar Games.' });
    await expect(frame).toBeVisible();
    // A decoded picture has a natural width, a broken or missing file has none.
    await expect.poll(() => frame.locator('img').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(720);
  }
});

test('every chapter opens under its official frame with the credit, an ending one after the tap', async ({ page }) => {
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), {
    key: SETTINGS_KEY,
    value: buildStoredSettings('ru', 'done', 'all'),
  });
  for (const number of [1, 2, 3, 4, 5]) {
    await page.goto(`./#/chapter/${number}`);
    const spoiler = page.getByRole('button', { name: /Показать спойлер/ });
    // The heading comes first, so a chapter that opens by a tap has its button on screen by then.
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    if (await spoiler.isVisible()) {
      await spoiler.click();
    }
    const frame = page.locator('figure').filter({ hasText: 'Официальный кадр, © Rockstar Games.' });
    await expect.poll(() => frame.locator('img').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(720);
  }
});
