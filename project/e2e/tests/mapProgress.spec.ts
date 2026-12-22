import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page, test } from '@playwright/test';

import { buildStoredSettings, SETTINGS_KEY } from './storedSettings';

// Place ids from data/regions that have an official frame, so a file named off its id shows up here.
const PLACES_WITH_FRAMES = ['vice-city', 'leonida-keys', 'grassrivers', 'port-gellhorn', 'ambrosia', 'mount-kalaga'];

// Leaflet draws the markers again when a zoom ends and drops a tap made while it runs.
async function waitForStillMap(page: Page): Promise<void> {
  await expect(page.locator('.tile-map-marker').first()).toBeVisible();
  await expect(page.locator('.leaflet-zoom-anim, .leaflet-pan-anim')).toHaveCount(0);
}

async function readLooks(elements: Locator): Promise<string[]> {
  return elements.evaluateAll((found) =>
    found.map((element) => `${element.getAttribute('data-tone')} ${element.querySelector('path')?.getAttribute('d')}`),
  );
}

async function findSouthernmostGroup(page: Page, count: number): Promise<Locator> {
  const groups = await page
    .locator('.tile-map-group')
    .filter({ hasText: new RegExp(`^${count}$`) })
    .all();
  const placed = await Promise.all(groups.map(async (group) => ({ group, top: (await group.boundingBox())?.y ?? 0 })));
  const [southernmost] = placed.sort((first, second) => second.top - first.top);
  if (!southernmost) {
    throw new Error(`No marker of ${count} points is on the map.`);
  }
  return southernmost.group;
}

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

test.describe('numbered markers', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), {
      key: SETTINGS_KEY,
      value: buildStoredSettings('ru', 'done', 'all'),
    });
  });

  test('a marker wears the icon and colour its layer has in the legend', async ({ page }) => {
    await page.goto('./#/map');
    await waitForStillMap(page);
    const markers = await readLooks(page.locator('.tile-map-dot'));
    // The legend is hidden from a screen reader with the picture, so its list is found among hidden elements.
    const legend = await readLooks(
      page.getByRole('list', { name: 'Значки точек', includeHidden: true }).locator('[data-tone]'),
    );
    expect(markers.length).toBeGreaterThan(0);
    for (const look of markers) {
      expect(legend).toContain(look);
    }
  });

  test('a tap comes closer to the points it parts and closes the cards of the last pick', async ({ page }) => {
    await page.goto('./#/map');
    await waitForStillMap(page);
    await page.locator('.tile-map-dot').first().click();
    await expect(page.getByRole('region', { name: 'Выбранная точка' })).toBeVisible();
    await waitForStillMap(page);
    const markers = page.locator('.tile-map-marker');
    const farCount = await markers.count();
    // Markers follow the order of the points, so the first one still stands for a point of the tapped group after it.
    await expect(markers.first()).toHaveText(/^\d+$/);
    await markers.first().click();
    await expect.poll(() => markers.count()).toBeGreaterThan(farCount);
    await expect(markers.first()).toBeInViewport();
    await expect(page.getByRole('region', { name: 'Выбранная точка' })).toHaveCount(0);
  });

  // Points that stand on one spot, so no zoom parts them: two aircraft in the far south of the state, where the state
  // map has the least room to lift them, and three records of Jason's house, whose cards are taller than the map.
  for (const { path, count, title } of [
    { path: 'map', count: 2, title: 'В этом месте 2 точки' },
    { path: 'map/southwind', count: 2, title: 'В этом месте 2 точки' },
    { path: 'map/leonida-keys', count: 3, title: 'В этом месте 3 точки' },
  ]) {
    test(`${count} points of one spot show their cards under their marker on #/${path}`, async ({ page }) => {
      await page.goto(`./#/${path}`);
      await waitForStillMap(page);
      const group = await findSouthernmostGroup(page, count);
      await group.click();
      await expect(page.getByRole('list', { name: title }).getByRole('article')).toHaveCount(count);
      const panel = page.getByRole('region', { name: title });
      await expect
        .poll(async () => {
          const map = await page.locator('.tile-map').boundingBox();
          const marker = await page.locator('.tile-map-group[data-picked]').boundingBox();
          const cards = await panel.boundingBox();
          return map && marker && cards && marker.y >= map.y && marker.y + marker.height <= cards.y;
        })
        .toBe(true);
      await page.screenshot({ path: `e2e/screenshots/16-${path.replace('/', '-')}-group.png` });
      const { violations } = await new AxeBuilder({ page }).include('.tile-map').analyze();
      expect(violations).toEqual([]);
    });
  }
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

// How much of a row's bar is painted, from 0 to 1: the fill slides, so its right edge is what the player sees.
async function measureFilledShare(row: Locator): Promise<number> {
  const track = await row.locator('.kit-progress-bar').boundingBox();
  const fill = await row.locator('.kit-progress-bar-fill').boundingBox();
  return track && fill ? (fill.x + fill.width - track.x) / track.width : -1;
}

test('progress keeps a mark after the app is opened again', async ({ page }) => {
  await page.goto('./#/welcome');
  await page.getByRole('button', { name: 'Начать' }).click();
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Прогресс' }).click();
  const hundred = page.getByRole('list', { name: 'По коллекциям' });
  await expect(hundred.getByRole('listitem').first()).toBeVisible();
  const meditations = page.getByRole('region', { name: 'Медитации' });
  await meditations.getByRole('button', { name: /^\+1 к счётчику/ }).click();
  await expect(meditations.getByRole('spinbutton')).toHaveValue('1');
  await expect(page.getByRole('region', { name: 'Коллекции для 100%' })).toContainText('1%');
  const row = hundred.getByRole('listitem').filter({ hasText: 'Медитации' });
  await expect(row).toContainText('1 из 15');
  await expect.poll(() => measureFilledShare(row)).toBeCloseTo(1 / 15, 2);
  await page.screenshot({ path: 'e2e/screenshots/12-progress.png' });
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
