import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

import { buildStoredSettings, SETTINGS_KEY } from './storedSettings';

// A player who finished the story with every spoiler shown sees the most of each screen, so the check covers the most.
const SEES_EVERYTHING = buildStoredSettings('ru', 'done', 'all');

// 320 px is the CSS width of the smallest iPhone SE, the narrowest phone the app is laid out for.
const NARROWEST_PHONE = { width: 320, height: 640 };

const SCREENS = [
  { path: '#/welcome', heading: 'Настроим справочник', fresh: true },
  { path: '#/chapter/2', heading: /^Глава 2/ },
  { path: '#/mission/gone-fishing', heading: 'Gone Fishing' },
  { path: '#/guide/grab-trailer-cash', heading: 'Заберите деньги из трейлера в лагере Kingfishers' },
  { path: '#/reference', heading: 'Темы' },
  { path: '#/topic/chapter-1-money', heading: /^Глава 1: деньги/ },
  { path: '#/topic/activities', heading: 'Активности' },
  { path: '#/group/vehicles', heading: 'Транспорт' },
  { path: '#/vehicles', heading: 'Машины' },
  { path: '#/vehicle/dinka-enduro', heading: 'Dinka Enduro' },
  { path: '#/endings', heading: 'Концовки' },
  { path: '#/trophies', heading: 'Трофеи' },
  { path: '#/controls', heading: 'Управление' },
  { path: '#/game-settings', heading: 'Настройки игры' },
  { path: '#/cheats', heading: 'Чит-коды' },
  { path: '#/map', heading: 'Карта' },
  { path: '#/map/mariana', heading: 'Округ Mariana' },
  { path: '#/map/vice-city', heading: 'Vice City' },
  { path: '#/progress', heading: 'Прогресс' },
  { path: '#/progress?open=flamingos', heading: 'Прогресс' },
  { path: '#/plan', heading: 'План на 100% и платину' },
  { path: '#/map?collection=meditations&route=1', heading: 'Карта' },
  { path: '#/bookmarks', heading: 'Закладки' },
  { path: '#/search', heading: 'Поиск' },
  { path: '#/search?q=деньги', heading: 'Поиск' },
  { path: '#/settings', heading: 'Настройки' },
  { path: '#/settings/sources', heading: 'Источники' },
  { path: '#/settings/patches', heading: 'Обновления игры' },
  { path: '#/settings/about', heading: 'О проекте' },
  { path: '#/no-such-screen', heading: 'Такой страницы нет' },
];

type Screen = (typeof SCREENS)[number];

// Opens the screen as a player who sees everything (first launch aside) and waits for data to replace the skeletons.
async function openScreen(page: Page, screen: Screen, settings = SEES_EVERYTHING) {
  if (!screen.fresh) {
    await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), {
      key: SETTINGS_KEY,
      value: settings,
    });
  }
  await page.goto(`./${screen.path}`);
  await expect(page.getByRole('heading', { level: 1, name: screen.heading, exact: true })).toBeVisible();
  // Skeletons give way to content before the check, or it would judge the placeholder.
  await expect(page.getByRole('status', { name: /^Загружаем/ })).toHaveCount(0);
}

for (const colorScheme of ['light', 'dark'] as const) {
  for (const screen of SCREENS) {
    test(`axe finds no WCAG A or AA violations on ${screen.path} in the ${colorScheme} theme`, async ({ page }) => {
      // Without motion: caught halfway through its fade-in, a screen shows paler text than the player reads.
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await openScreen(page, screen);
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      expect(
        results.violations.map((violation) => ({
          id: violation.id,
          nodes: violation.nodes.map((node) => node.target.join(' ')),
        })),
      ).toEqual([]);
    });
  }
}

// The dark theme swaps colour tokens only, so the width check runs in one theme.
for (const screen of SCREENS) {
  test(`nothing on ${screen.path} sticks out sideways at the narrowest phone width`, async ({ page }) => {
    await page.setViewportSize(NARROWEST_PHONE);
    await openScreen(page, screen);
    // A phone browser stretches innerWidth to fit wide content, so the content is measured against the width set above.
    const contentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(contentWidth).toBeLessThanOrEqual(NARROWEST_PHONE.width);
  });
}

// Words of the screen's title that run over two lines. The map hides its title from view in a box of one pixel.
function findBrokenTitleWords(): string[] {
  const title = document.querySelector('h1');
  const words = title?.firstChild;
  if (!words || title.clientWidth <= 1) return [];
  return [...(words.textContent ?? '').matchAll(/[^\s-]+/g)].flatMap(({ 0: word, index }) => {
    const range = document.createRange();
    range.setStart(words, index);
    range.setEnd(words, index + word.length);
    return new Set([...range.getClientRects()].map((box) => Math.round(box.top))).size > 1 ? [word] : [];
  });
}

// The largest letters on the narrowest phone in the language with the longer words is the tightest case there is.
for (const screen of SCREENS.filter(({ fresh }) => !fresh)) {
  test(`nothing on ${screen.path} sticks out sideways with the largest text`, async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'Widths come from the same styles, so one engine is enough');
    await page.setViewportSize(NARROWEST_PHONE);
    await openScreen(page, screen, buildStoredSettings('ru', 'done', 'all', 'largest'));
    await expect(page.locator('html')).toHaveCSS('font-size', '20px');
    const contentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(contentWidth).toBeLessThanOrEqual(NARROWEST_PHONE.width);
    expect(await page.evaluate(findBrokenTitleWords)).toEqual([]);
  });
}

// Far more stops than the chapter screen has before the tab bar, so a missing tab ends the walk instead of hanging it.
const MAX_TAB_PRESSES = 200;

test('the keyboard alone reaches a bottom tab with a visible focus ring and opens it', async ({
  page,
  browserName,
}) => {
  // WebKit, like Safari by default, moves Tab only between form controls and never to a link.
  test.skip(browserName === 'webkit', 'WebKit does not move Tab focus to links');
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), {
    key: SETTINGS_KEY,
    value: SEES_EVERYTHING,
  });
  await page.goto('./#/chapter/2');
  await expect(page.getByRole('heading', { level: 1, name: /^Глава 2/ })).toBeVisible();
  const mapTab = page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Карта' });
  for (
    let presses = 0;
    presses < MAX_TAB_PRESSES && !(await mapTab.evaluate((link) => link === document.activeElement));
    presses++
  ) {
    await page.keyboard.press('Tab');
  }
  await expect(mapTab).toBeFocused();
  const ringOf = () =>
    mapTab.evaluate((link) => {
      const style = getComputedStyle(link);
      return `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor} ${style.boxShadow}`;
    });
  const focusedRing = await ringOf();
  // The focused look is compared with the same link unfocused, so a zero-width or transparent outline does not pass.
  await mapTab.blur();
  await expect.poll(ringOf).not.toBe(focusedRing);
  await mapTab.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Карта' })).toBeVisible();
});
