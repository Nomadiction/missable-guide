import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page, test } from '@playwright/test';

import { buildStoredSettings, SETTINGS_KEY } from './storedSettings';
import { setTopInset } from './setTopInset';
import { startGuide } from './startGuide';

// Place ids from data/regions that have an official frame, so a file named off its id shows up here.
const PLACES_WITH_FRAMES = ['vice-city', 'leonida-keys', 'grassrivers', 'port-gellhorn', 'ambrosia', 'mount-kalaga'];

// Leaflet draws the markers again when a zoom ends and drops a tap made while it runs.
async function waitForStillMap(page: Page): Promise<void> {
  await expect(page.locator('.tile-map-marker').first()).toBeVisible();
  await expect(page.locator('.leaflet-zoom-anim, .leaflet-pan-anim')).toHaveCount(0);
}

// Whether a finger on the middle of an element lands on it and not on what lies over it.
async function isOnTop(element: Locator): Promise<boolean> {
  return element.evaluate((found) => {
    const { left, top, width, height } = found.getBoundingClientRect();
    return found.contains(document.elementFromPoint(left + width / 2, top + height / 2));
  });
}

async function readLooks(elements: Locator): Promise<string[]> {
  return elements.evaluateAll((found) =>
    found.map((element) => `${element.getAttribute('data-tone')} ${element.querySelector('path')?.getAttribute('d')}`),
  );
}

// Groups of points from the top of the map down, all of them or those of `count` points.
async function findGroups(page: Page, count?: number): Promise<Locator[]> {
  const groups = page.locator('.tile-map-group');
  const chosen = await (count ? groups.filter({ hasText: new RegExp(`^${count}$`) }) : groups).all();
  const placed = await Promise.all(chosen.map(async (group) => ({ group, top: (await group.boundingBox())?.y ?? 0 })));
  return placed.sort((first, second) => first.top - second.top).map(({ group }) => group);
}

// Markers of single points a finger can reach, from the left. Leaflet keeps those past the edge in the page too, and the
// controls or the sheet may cover others.
async function findDotsInSight(page: Page): Promise<Locator[]> {
  const dots = await page.locator('.tile-map-dot').all();
  const placed = await Promise.all(
    dots.map(async (dot) => ({ dot, left: (await dot.boundingBox())?.x ?? 0, isFree: await isOnTop(dot) })),
  );
  return placed
    .filter(({ isFree }) => isFree)
    .sort((first, second) => first.left - second.left)
    .map(({ dot }) => dot);
}

function pickMarker(markers: Locator[], position: number): Locator {
  const marker = markers.at(position);
  if (!marker) {
    throw new Error('No such marker is on the map.');
  }
  return marker;
}

test('the map draws the tiles with our points, opens a point and a place, and filters by layer', async ({ page }) => {
  await page.goto('./#/welcome');
  await startGuide(page);
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Карта' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Карта' })).toBeVisible();
  // A tile Leaflet marks loaded came from public/tiles, so the copy and the address template are both right.
  await expect(page.locator('.leaflet-tile-loaded').first()).toBeVisible();
  // All points of the state may stand in groups on a small screen, and a tap on a group parts it.
  await waitForStillMap(page);
  await pickMarker(await findGroups(page), 0).click();
  await expect.poll(async () => (await findDotsInSight(page)).length).toBeGreaterThan(0);
  await waitForStillMap(page);
  await pickMarker(await findDotsInSight(page), 0).click();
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
  await page.getByRole('radio', { name: 'Тайники', exact: true }).click();
  await expect(page).toHaveURL(/layer=stash/);
  await page.screenshot({ path: 'e2e/screenshots/11-map-place.png', fullPage: true });
});

test('the map finds a place by a misspelled name, keeps a tick after a reload and hides ticked points', async ({
  page,
}) => {
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), {
    key: SETTINGS_KEY,
    value: buildStoredSettings('ru', 'done', 'all'),
  });
  await page.goto('./#/map');
  await waitForStillMap(page);
  await page.getByLabel('Найти на карте').fill('мидитация');
  const points = page.getByRole('region', { name: 'Точки', exact: true }).getByRole('article');
  await expect(points.first()).toContainText('Медитация');
  await expect(page.getByRole('list', { name: 'Места' })).toHaveCount(0);
  // The full name leaves one point, so its marker stands alone on the map of the whole state.
  await page.getByLabel('Найти на карте').fill('Медитация Waterfall');
  await expect(points).toHaveCount(1);
  const tick = points.first().getByRole('button', { name: /^Готово: / });
  await tick.click();
  await expect(tick).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await waitForStillMap(page);
  await expect(page.locator('.tile-map-dot[data-done]')).toHaveCount(1);
  await expect(tick).toHaveAttribute('aria-pressed', 'true');
  await page.getByLabel('Найти на карте').fill('мидитация');
  await expect(points).not.toHaveCount(1);
  const found = await points.count();
  await page.getByRole('button', { name: /^Фильтры карты/ }).click();
  // The whole row turns the switch, so the tap lands on its label.
  await page.getByRole('group', { name: 'Фильтры карты' }).getByText('Скрыть найденное').click();
  await expect(points).toHaveCount(found - 1);
  await page.screenshot({ path: 'e2e/screenshots/11b-map-search.png', fullPage: true });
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
    await page.getByRole('button', { name: 'Значки точек' }).click();
    const legend = await readLooks(page.getByRole('list', { name: 'Значки точек' }).locator('[data-tone]'));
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
    // The cards of the first pick lie over the bottom of the map and the search over its top, so the topmost group
    // between them is the one free to tap.
    const groups = await findGroups(page);
    const onTop = await Promise.all(groups.map(isOnTop));
    await pickMarker(
      groups.filter((_, index) => onTop[index]),
      0,
    ).click();
    await expect.poll(() => markers.count()).toBeGreaterThan(farCount);
    await waitForStillMap(page);
    const map = await page.locator('.tile-map').boundingBox();
    const placed = await Promise.all((await markers.all()).map((marker) => marker.boundingBox()));
    const inside = placed.filter((box) => map && box && box.y >= map.y && box.y + box.height <= map.y + map.height);
    expect(inside.length).toBeGreaterThan(1);
    await expect(page.getByRole('region', { name: 'Выбранная точка' })).toHaveCount(0);
  });

  // Two aircraft recorded at one spot in the far south of the state, where the state map has the least room to lift them
  // over the cards. Then two groups of one search: three records of Jason's house, and three places south of it, which a
  // tap parts right above the sheet. The layer and the query leave out the points nearby, which would join their marker.
  for (const { path, count, position, group } of [
    { path: 'map?layer=vehicle', count: 2, position: -1, group: 'two aircraft' },
    { path: 'map/southwind?layer=vehicle', count: 2, position: -1, group: 'two aircraft' },
    { path: `map?q=${encodeURIComponent('дом джейсона')}`, count: 3, position: 0, group: 'one house' },
    { path: `map?q=${encodeURIComponent('дом джейсона')}`, count: 3, position: -1, group: 'three places' },
  ]) {
    test(`a tap parts ${group}, and each point shows its card under it on #/${path}`, async ({ page }) => {
      await page.goto(`./#/${path}`);
      await waitForStillMap(page);
      await pickMarker(await findGroups(page, count), position).click();
      await waitForStillMap(page);
      // A neighbour of the group may come into view beside its points.
      await expect.poll(async () => (await findDotsInSight(page)).length).toBeGreaterThanOrEqual(count);
      const panel = page.getByRole('region', { name: 'Выбранная точка' });
      for (let index = 0; index < count; index += 1) {
        await pickMarker(await findDotsInSight(page), index).click();
        await expect(page.getByRole('list', { name: 'Выбранная точка' }).getByRole('article')).toHaveCount(1);
        await expect
          .poll(async () => {
            const controls = await page.locator('.map-top').boundingBox();
            const marker = await page.locator('.tile-map-dot[data-picked]').boundingBox();
            const card = await panel.boundingBox();
            if (!controls || !marker || !card) return false;
            return marker.y >= controls.y + controls.height && marker.y + marker.height <= card.y;
          })
          .toBe(true);
        await waitForStillMap(page);
        // Let the pick go, so its card does not lie over the next marker. The left edge has neither marker nor control.
        await page.locator('.tile-map').click({ position: { x: 6, y: 300 } });
        await expect(panel).toHaveCount(0);
      }
      await page.screenshot({
        path: `e2e/screenshots/16-${group.replace(' ', '-')}-${path.split('?')[0]?.replace('/', '-')}.png`,
      });
      const { violations } = await new AxeBuilder({ page }).include('.tile-map').analyze();
      expect(violations).toEqual([]);
    });
  }
});

test.describe('the first view of the state', () => {
  // The top inset is what Telegram covers with its own buttons when it opens an app full screen.
  const screens = [
    { width: 320, height: 568, topInset: 0 },
    { width: 375, height: 700, topInset: 100 },
  ];
  for (const { width, height, topInset } of screens) {
    test(`keeps every marker clear of the controls at ${width}x${height}, inset ${topInset}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.addInitScript(
        ({ key, value, inset }) => {
          localStorage.setItem(key, value);
          // The Telegram SDK writes this property on the root itself, so the test's value has to outrank it.
          const insets = new CSSStyleSheet();
          insets.replaceSync(`:root { --tg-viewport-content-safe-area-inset-top: ${inset}px !important; }`);
          document.adoptedStyleSheets = [insets];
        },
        { key: SETTINGS_KEY, value: buildStoredSettings('ru', 1, 'all'), inset: topInset },
      );
      await page.goto('./#/map');
      await waitForStillMap(page);
      const controls = await page.locator('.map-top').boundingBox();
      const sheet = await page.locator('.map-sheet').boundingBox();
      const markers = await page.locator('.tile-map-marker').all();
      const boxes = await Promise.all(markers.map((marker) => marker.boundingBox()));
      const tops = boxes.map((box) => box?.y ?? 0);
      const bottoms = boxes.map((box) => (box ? box.y + box.height : Infinity));
      const search = await page.getByLabel('Найти на карте').boundingBox();
      expect(search?.y).toBeGreaterThan(topInset);
      expect(Math.min(...tops)).toBeGreaterThanOrEqual((controls?.y ?? Infinity) + (controls?.height ?? 0));
      expect(Math.max(...bottoms)).toBeLessThanOrEqual(sheet?.y ?? 0);
    });
  }
});

test('the sheet of the lists goes up over the map and back, and the map stays where the player left it', async ({
  page,
}) => {
  const TOP_INSET = 74;
  await setTopInset(page, TOP_INSET);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), {
    key: SETTINGS_KEY,
    value: buildStoredSettings('ru', 'done', 'all'),
  });
  for (const path of ['map', 'map/leonida-keys']) {
    await page.goto(`./#/${path}`);
    await waitForStillMap(page);
    await page.locator('.leaflet-control-zoom-in').click();
    await waitForStillMap(page);
    const readView = async () => ({
      box: await page.locator('.tile-map').boundingBox(),
      pane: await page.locator('.leaflet-map-pane').evaluate((pane: HTMLElement) => pane.style.transform),
    });
    const view = await readView();
    await expect(page.getByRole('list', { name: 'Места' }).getByRole('link').first()).not.toBeInViewport({ ratio: 1 });
    await page.getByRole('button', { name: 'Списком' }).click();
    await expect(page.getByRole('list', { name: 'Места' }).getByRole('link').first()).toBeInViewport({ ratio: 1 });
    // It ends right under Telegram's controls, with no stripe of the map left over it.
    await expect(page.locator('.map-sheet')).toHaveAttribute('data-place', 'full');
    await expect.poll(async () => (await page.locator('.map-sheet').boundingBox())?.y).toBeCloseTo(TOP_INSET, 0);
    // Down to the end of the page the map stays covered and still.
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.getByRole('button', { name: 'На карту' }).click();
    await expect(page.getByRole('button', { name: 'Списком' })).toBeVisible();
    await expect.poll(readView).toEqual(view);
  }
});

// The usual phone of the project, the smallest one and a phone on its side.
for (const viewport of [null, { width: 320, height: 568 }, { width: 740, height: 360 }]) {
  const size = viewport ? `${viewport.width}x${viewport.height}` : 'usual';
  test(`no control over the map covers another on a ${size} screen, with a panel open as well`, async ({ page }) => {
    if (viewport) await page.setViewportSize(viewport);
    // The driver scrolls the page to reach a button of a screen that still slides in, and the sheet would come up with
    // it.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), {
      key: SETTINGS_KEY,
      value: buildStoredSettings('ru', 'done', 'all', 'largest'),
    });
    for (const path of ['map', 'map?collection=meditations', 'map/leonida-keys']) {
      await page.goto(`./#/${path}`);
      await waitForStillMap(page);
      for (const panel of [null, /^Фильтры карты/, 'Значки точек']) {
        if (panel) await page.getByRole('button', { name: panel }).click();
        const findCovered = () =>
          page.evaluate(() => {
            const parts = [
              '.map-top .kit-field',
              '.map-top .kit-fieldset',
              '.map-collection-bar',
              '.kit-popover:first-child > button',
              '.kit-popover:last-child > button',
              '.leaflet-control-zoom',
              '.kit-popover-panel',
              '.map-sheet',
            ].flatMap((selector) => {
              const element = document.querySelector(selector);
              return element ? [{ selector, box: element.getBoundingClientRect() }] : [];
            });
            return parts.flatMap((first, index) =>
              parts
                .slice(index + 1)
                .filter(
                  ({ box }) =>
                    box.left < first.box.right - 1 &&
                    box.right > first.box.left + 1 &&
                    box.top < first.box.bottom - 1 &&
                    box.bottom > first.box.top + 1,
                )
                .map(({ selector }) => `${first.selector} and ${selector}`),
            );
          });
        // The controls of another map are measured before the browser paints them, which a check may come ahead of.
        await expect.poll(findCovered, `${path}, panel ${String(panel)}`).toEqual([]);
      }
    }
  });
}

for (const [width, height] of [
  [375, 667],
  [412, 839],
] as const) {
  test(`the legend shows its last line over the sheet on a ${width}x${height} screen, in a search too`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), {
      key: SETTINGS_KEY,
      value: buildStoredSettings('ru', 'done', 'all'),
    });
    await page.goto('./#/map');
    await waitForStillMap(page);
    for (const query of ['', 'медитация']) {
      await page.getByLabel('Найти на карте').fill(query);
      await page.getByRole('button', { name: 'Значки точек' }).click();
      const link = page.getByRole('link', { name: 'Откуда карта и точки' });
      // The panel scrolls inside itself, and the page has to stay where it is.
      await link.evaluate((element) => {
        const panel = element.closest('.kit-popover-panel');
        panel?.scrollTo(0, panel.scrollHeight);
      });
      await expect.poll(() => isOnTop(link)).toBe(true);
      await page.getByRole('button', { name: 'Значки точек' }).click();
    }
  });
}

test('the card of a point picked in a search stands over the sheet', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), {
    key: SETTINGS_KEY,
    value: buildStoredSettings('ru', 'done', 'all'),
  });
  await page.goto('./#/map');
  await waitForStillMap(page);
  await page.getByLabel('Найти на карте').fill('Медитация Waterfall');
  await expect(page.locator('.tile-map-dot')).toHaveCount(1);
  await waitForStillMap(page);
  await page.locator('.tile-map-dot').click();
  const card = page.getByRole('region', { name: 'Выбранная точка' });
  await expect(card).toBeVisible();
  await expect.poll(() => isOnTop(card)).toBe(true);
});

test('a tick that hides a point leaves the map where the player moved it', async ({ page }) => {
  // Without motion a moved map shows its new view at once, so the check cannot pass while the map is still on its way.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), {
    key: SETTINGS_KEY,
    value: buildStoredSettings('ru', 'done', 'all'),
  });
  await page.goto('./#/map?left=1');
  await waitForStillMap(page);
  await page.locator('.tile-map-dot').first().click();
  for (let step = 0; step < 2; step += 1) {
    await page.locator('.leaflet-control-zoom-in').click();
    await waitForStillMap(page);
  }
  // Leaflet moves the pane when the map is dragged and every marker when it is zoomed.
  const readPlaces = (elements: Locator) =>
    elements.evaluateAll((found) => found.map((element) => (element as HTMLElement).style.transform));
  const pane = page.locator('.leaflet-map-pane');
  const markers = page.locator('.tile-map-marker');
  const panePlace = await readPlaces(pane);
  const markerPlaces = await readPlaces(markers);
  await page
    .getByRole('region', { name: 'Выбранная точка' })
    .getByRole('button', { name: /^Готово/ })
    .click();
  await expect(page.getByRole('region', { name: 'Выбранная точка' })).toHaveCount(0);
  await expect(markers).toHaveCount(markerPlaces.length - 1);
  expect(await readPlaces(pane)).toEqual(panePlace);
  expect(markerPlaces).toEqual(expect.arrayContaining(await readPlaces(markers)));
});

test.describe('without the tiles', () => {
  // WebKit does not route requests of a page a service worker controls, so the worker stays off for this check.
  test.use({ serviceWorkers: 'block' });

  test('the map gives way to the scheme of plates', async ({ page }) => {
    await page.route('**/tiles/**', (route) => route.abort());
    await page.goto('./#/welcome');
    await startGuide(page);
    await page.goto('./#/map');
    await expect(page.getByText(/Схема своя и условная/)).toBeVisible();
    // The plates come from the bundle's own SVG, so a tap on one checks the scheme and the address together.
    await page.locator('[data-place="vice-dale"]').click();
    await expect(page.getByRole('heading', { level: 1, name: 'Округ Vice-Dale' })).toBeVisible();
  });

  test('the name of a place stands clear of the round buttons', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), {
      key: SETTINGS_KEY,
      value: buildStoredSettings('ru', 'done', 'all'),
    });
    await page.route('**/tiles/**', (route) => route.abort());
    await page.goto('./#/map/vespucci-island');
    await expect(page.getByRole('heading', { level: 1, name: 'Vespucci Island' })).toBeVisible();
    // The tools of the scheme come without the legend, so the map has given way to it for good.
    await expect(page.getByRole('button', { name: /^Фильтры карты/ })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Значки точек' })).toBeHidden();
    await expect(page.locator('.tile-map')).toHaveCount(0);
    const nameRight = await page.getByRole('heading', { level: 1 }).evaluate((heading) => {
      const words = document.createRange();
      words.selectNodeContents(heading);
      return words.getBoundingClientRect().right;
    });
    const buttons = await page.getByRole('navigation', { name: 'Поиск и настройки' }).boundingBox();
    expect(nameRight).toBeLessThanOrEqual(buttons?.x ?? 0);
  });
});

test('progress keeps a mark after the app is opened again', async ({ page }) => {
  await page.goto('./#/welcome');
  await startGuide(page);
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Прогресс' }).click();
  const hundred = page.getByRole('list', { name: 'По коллекциям' });
  await expect(hundred.getByRole('listitem').first()).toBeVisible();
  const meditations = page.getByRole('region', { name: 'Медитации' });
  await meditations.getByRole('button', { name: /^Медитации/ }).click();
  await meditations.getByRole('button', { name: /^\+1 к счётчику/ }).click();
  await expect(meditations.getByRole('spinbutton')).toHaveValue('1');
  await expect(page.getByRole('region', { name: 'Коллекции для 100%' })).toContainText('1%');
  await expect(meditations.getByRole('button', { name: /^Медитации/ })).toContainText('1 из 15');
  await page.screenshot({ path: 'e2e/screenshots/12-progress.png' });
  // The open collection is in the address, so the reload keeps it as well.
  await page.reload();
  await expect(meditations.getByRole('spinbutton')).toHaveValue('1');
});

test('a tick in the list of what a chapter takes away is there after the app is opened again', async ({ page }) => {
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), {
    key: SETTINGS_KEY,
    value: buildStoredSettings('ru', 1, 'my-chapter'),
  });
  await page.goto('./#/');
  const gone = page.getByRole('region', { name: 'Успеть до конца главы' });
  const tick = gone.getByRole('button', { name: /^Готово/ }).first();
  const count = page.getByText(/^Осталось \d+ из \d+$/);
  const [, total] = /из (\d+)$/.exec(await count.innerText()) ?? [];
  await tick.click();
  await expect(count).toHaveText(`Осталось ${Number(total) - 1} из ${total}`);
  await page.reload();
  await expect(tick).toHaveAttribute('aria-pressed', 'true');
  await page.screenshot({ path: 'e2e/screenshots/17-chapter-ticks.png' });
});

test('progress fits a 320 px screen with the longest counter name', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#/welcome');
  await startGuide(page);
  await page.goto('./#/progress?open=waink');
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

test('every place with a frame shows the loaded picture on the sheet of its lists', async ({ page }) => {
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), {
    key: SETTINGS_KEY,
    value: buildStoredSettings('ru', 'done', 'all'),
  });
  for (const placeId of PLACES_WITH_FRAMES) {
    await page.goto(`./#/map/${placeId}`);
    const frame = page.locator('.map-place-frame');
    // A decoded picture has a natural width, a broken or missing file has none.
    await expect.poll(() => frame.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(1600);
  }
});

test('every chapter opens under its frame, an ending one after the tap', async ({ page }) => {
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
    const frame = page.locator('.kit-screen-hero img');
    await expect.poll(() => frame.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(1600);
  }
});

test.describe('the card of a point over the map', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), {
      key: SETTINGS_KEY,
      value: buildStoredSettings('ru', 'done', 'all'),
    });
  });

  const findCard = (page: Page) => page.getByRole('region', { name: 'Выбранная точка' });

  async function readBox(element: Locator) {
    const box = await element.boundingBox();
    if (!box) {
      throw new Error('The element is not on the screen.');
    }
    return { top: box.y, bottom: box.y + box.height, middle: box.x + box.width / 2 };
  }

  // Opens the route of a collection and checks that its first two stops stand between the controls and the card.
  async function walkTwoStops(page: Page): Promise<void> {
    // The card stands in its place at once, so it is not measured on its way up.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./#/map?collection=meditations&route=1');
    await waitForStillMap(page);
    const next = page.getByRole('button', { name: /^Следующая точка/ });
    // The first stop is picked by the route itself, the second by the button.
    for (const position of [1, 2]) {
      await expect(findCard(page)).toContainText(`Точка ${position} из`);
      await expect
        .poll(async () => {
          // Null while Leaflet draws the markers again.
          const marker = await page.locator('.tile-map-marker [data-picked]').boundingBox();
          const controls = await readBox(page.locator('.map-top'));
          const card = await readBox(findCard(page));
          return marker !== null && marker.y >= controls.bottom && marker.y + marker.height <= card.top;
        })
        .toBe(true);
      if (position === 1) await next.click();
    }
  }

  test('a route keeps its stop in sight in the largest text', async ({ page }) => {
    await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), {
      key: SETTINGS_KEY,
      value: buildStoredSettings('ru', 'done', 'all', 'largest'),
    });
    await walkTwoStops(page);
    await expect(page.locator('html')).toHaveAttribute('data-text-size', 'largest');
  });

  // Checks that the bar at the foot of a route card lies over no control the keyboard reaches.
  async function expectBarClearOfFocus(page: Page): Promise<void> {
    const card = findCard(page);
    const bar = page.locator('.map-route-bar');
    const controls = await card.locator(':is(a, button):not(.map-route-bar *)').all();
    expect(controls.length).toBeGreaterThan(1);
    for (const control of controls) {
      await control.focus();
      // WebKit scrolls to the control a frame after it takes the focus.
      await expect.poll(async () => (await readBox(control)).bottom - (await readBox(bar)).top).toBeLessThanOrEqual(1);
    }
  }

  test('the keyboard finds no control of a route card under the button that stays in sight', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await walkTwoStops(page);
    // Taller than any font here makes it, and the same on every system, so the card keeps room for a control over it.
    await page.addStyleTag({ content: '.map-route-bar { box-sizing: border-box; height: 10rem; }' });
    await expectBarClearOfFocus(page);
    await expect(page.locator('.map-route-bar')).toHaveCSS('position', 'sticky');
  });

  test('the button of a route card leaves its place in sight to the card where the largest text needs it', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), {
      key: SETTINGS_KEY,
      value: buildStoredSettings('ru', 'done', 'all', 'largest'),
    });
    await page.goto('./#/map?collection=meditations&route=1');
    await waitForStillMap(page);
    await expect(findCard(page)).toContainText('Точка 1 из');
    await expect(page.locator('html')).toHaveAttribute('data-text-size', 'largest');
    await expectBarClearOfFocus(page);
    await expect(page.locator('.map-route-bar')).toHaveCSS('position', 'static');
  });

  test('a low screen leaves the card its height, and nothing covers the button that closes it', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto('./#/map?collection=meditations&route=1');
    await waitForStillMap(page);
    const { top, bottom } = await readBox(findCard(page));
    expect(bottom - top).toBeGreaterThanOrEqual(150);
    await findCard(page).getByRole('button', { name: 'Закрыть карточку' }).click();
    await expect(findCard(page)).toHaveCount(0);
  });

  test('a route keeps its stop in sight, and the note about a tick covers no button of it', async ({ page }) => {
    await walkTwoStops(page);
    await findCard(page).getByRole('button', { name: 'Готово' }).click();
    const note = await readBox(page.locator('.kit-toast'));
    const card = await readBox(findCard(page));
    expect(note.bottom).toBeLessThanOrEqual(card.top);
  });

  test('a pull down closes it, and a slip of the finger does not', async ({ page }) => {
    await page.goto('./#/map');
    await waitForStillMap(page);
    await page.locator('.tile-map-dot').first().click();
    const pull = async (distance: number) => {
      const bar = await readBox(page.locator('.tile-map-overlay-bar'));
      await page.mouse.move(bar.middle, bar.top + 6);
      await page.mouse.down();
      await page.mouse.move(bar.middle, bar.top + 6 + distance, { steps: 4 });
      await page.mouse.up();
    };
    await expect(findCard(page)).toBeVisible();
    await pull(30);
    await expect(findCard(page)).toHaveCSS('translate', 'none');
    await pull(100);
    await expect(findCard(page)).toHaveCount(0);
  });
});
