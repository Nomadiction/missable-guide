import { expect, type Page, test } from '@playwright/test';

import { setTopInset } from './setTopInset';
import { buildStoredSettings, SETTINGS_KEY } from './storedSettings';

// A tall Android phone: short screens leave the most empty space below their content on it.
const TALL_PHONE = { width: 412, height: 839 };
// Enough presses to walk every control of the longest screen checked below.
const TAB_PRESSES = 60;
// The tabs float, but a wider gap would read as tabs that came loose from the edge.
const MAX_TABS_GAP = 16;
// Long enough for the wait of a screen to be drawn before each file of the guide comes.
const SLOW_ANSWER_MS = 400;

async function openAsReturningPlayer(page: Page, path: string) {
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), {
    key: SETTINGS_KEY,
    value: buildStoredSettings('ru', 'done', 'all'),
  });
  await page.setViewportSize(TALL_PHONE);
  await page.goto(`./${path}`);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('status', { name: /^Загружаем/ })).toHaveCount(0);
}

for (const path of ['#/bookmarks', '#/settings/patches', '#/no-such-screen']) {
  test(`the section tabs float just above the bottom edge of the short screen ${path}`, async ({ page }) => {
    await openAsReturningPlayer(page, path);
    const tabs = await page.getByRole('navigation', { name: 'Разделы' }).boundingBox();
    if (!tabs) throw new Error('The section tabs are not on the screen');
    const gap = TALL_PHONE.height - (tabs.y + tabs.height);
    expect(gap).toBeGreaterThan(0);
    expect(gap).toBeLessThanOrEqual(MAX_TABS_GAP);
  });
}

for (const path of ['#/settings', '#/progress', '#/topic/chapter-1-money']) {
  test(`keyboard focus on ${path} is never hidden whole above the screen or under the notices or tabs`, async ({
    page,
  }) => {
    await openAsReturningPlayer(page, path);
    const hidden: string[] = [];
    for (let press = 0; press < TAB_PRESSES; press += 1) {
      await page.keyboard.press('Tab');
      const verdict = await page.evaluate(() => {
        const focused = document.activeElement;
        const notices = document.querySelector('.app-layout-notices');
        const tabs = document.querySelector('.app-layout-tabs');
        if (!focused || !tabs || tabs.contains(focused)) return null;
        const box = focused.getBoundingClientRect();
        const isUnderTabs = box.top >= tabs.getBoundingClientRect().top;
        const isAboveSight = box.bottom <= Math.max(0, notices?.getBoundingClientRect().bottom ?? 0);
        return isUnderTabs || isAboveSight ? (focused.textContent ?? focused.tagName).trim().slice(0, 40) : null;
      });
      if (verdict) hidden.push(verdict);
    }
    expect(hidden).toEqual([]);
  });
}

test.describe('under the clock and the buttons of Telegram', () => {
  const TOP_INSET = 74;

  for (const path of ['#/', '#/reference', '#/progress', '#/settings', '#/topic/chapter-1-money', '#/map']) {
    test(`no words of ${path} show there once it is scrolled`, async ({ page }) => {
      await setTopInset(page, TOP_INSET);
      await openAsReturningPlayer(page, path);
      for (const scrolled of [60, 200, 500, 900]) {
        await page.evaluate((top) => window.scrollTo(0, top), scrolled);
        // The strip and the round buttons fade, so the look settles a moment later.
        await expect
          .poll(() =>
            page.evaluate((inset) => {
              // A finger goes through the strip, so the page does not name it among what lies at a point.
              const strip = document.querySelector('.app-layout-strip[data-filled]');
              if (strip && getComputedStyle(strip).opacity === '1') return [];
              const seen = new Set<string>();
              for (let x = 8; x < window.innerWidth; x += 12) {
                for (let y = 4; y < inset; y += 10) {
                  // From the top layer down to the head of the map's sheet, which hides what is under it.
                  for (const element of document.elementsFromPoint(x, y)) {
                    if (element.closest('.map-sheet-head')) break;
                    const isFaded =
                      Number(getComputedStyle(element.closest('.app-layout-header') ?? element).opacity) < 1;
                    const hasWords = [...element.childNodes].some(
                      (node) => node.nodeType === 3 && node.nodeValue?.trim(),
                    );
                    if (!isFaded && (hasWords || element.matches('svg'))) seen.add(element.textContent ?? '');
                  }
                }
              }
              return [...seen];
            }, TOP_INSET),
          )
          .toEqual([]);
      }
    });
  }
});

test('a change of language moves nothing on the settings screen', async ({ page }) => {
  // Without motion the screen stands in its place at once.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openAsReturningPlayer(page, '#/settings');
  const readPlaces = () =>
    page
      .locator('main :is(fieldset, h2)')
      .evaluateAll((found) => found.map((element) => element.getBoundingClientRect().top + window.scrollY));
  await expect(page.getByRole('group', { name: 'Размер текста' })).toBeVisible();
  const places = await readPlaces();
  await page.getByLabel('English').check();
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
  expect(await readPlaces()).toEqual(places);
});

interface JumpLog {
  jumps: string[];
}

test.describe('on a slow network', () => {
  // The offline worker would answer for the guide before the route below could hold it.
  test.use({ serviceWorkers: 'block' });

  const SCREENS = ['', 'reference', 'map', 'progress', 'plan', 'trophies', 'topic/completion-100', 'settings'];
  for (const path of SCREENS) {
    test(`nothing already on the screen moves when the guide comes to #/${path}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.addInitScript(() => {
        const log: JumpLog = { jumps: [] };
        Object.assign(window, log);
        const lastTops = new Map<Element, number>();
        const compareTops = () => {
          for (const element of document.querySelectorAll('main :is(h1, h2, a, button, fieldset), nav a, footer')) {
            const box = element.getBoundingClientRect();
            // Hidden from view, as the round buttons are over the map.
            if (box.height === 0) {
              lastTops.delete(element);
              continue;
            }
            const top = Math.round(box.top + window.scrollY);
            const last = lastTops.get(element);
            // A pixel is rounding. What starts under the screen may move, as nobody sees it.
            if (last !== undefined && Math.abs(last - top) > 1 && Math.min(last, top) < window.innerHeight) {
              log.jumps.push(`${element.tagName} "${(element.textContent ?? '').slice(0, 30)}" ${last} to ${top}`);
            }
            lastTops.set(element, top);
          }
          requestAnimationFrame(compareTops);
        };
        requestAnimationFrame(compareTops);
      });
      await page.route('**/bundle/**', async (route) => {
        await new Promise((resolve) => setTimeout(resolve, SLOW_ANSWER_MS));
        await route.continue();
      });
      await openAsReturningPlayer(page, `#/${path}`);
      await expect(page.getByRole('contentinfo')).toBeAttached();
      // The log is written once a frame, so the last change is in it two frames later.
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
      expect(await page.evaluate(() => (window as unknown as JumpLog).jumps)).toEqual([]);
    });
  }
});

test('the round buttons over the screen stay inside the narrowest phone width', async ({ page }) => {
  await openAsReturningPlayer(page, '#/settings');
  // 320 px is the CSS width of the smallest iPhone SE.
  await page.setViewportSize({ width: 320, height: 640 });
  const links = await page.locator('.app-layout-header a').all();
  expect(links.length).toBeGreaterThan(0);
  for (const link of links) {
    const box = await link.boundingBox();
    expect(box?.x).toBeGreaterThanOrEqual(0);
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(320);
  }
});
