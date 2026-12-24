import { expect, test } from '@playwright/test';

import { startGuide } from './startGuide';

test('a new player answers three questions and lands on their chapter', async ({ page }) => {
  await page.goto('./');
  await expect(page).toHaveURL(/#\/welcome$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Настроим справочник', exact: true })).toBeVisible();
  await page.screenshot({ path: 'e2e/screenshots/01-welcome.png', fullPage: true });

  await startGuide(page, 'ru', 'Глава 2');
  await expect(page.getByRole('heading', { level: 1, name: /^Глава 2/ })).toBeVisible();
  const gone = page.getByRole('region', { name: 'Успеть до конца главы' });
  await expect(gone.getByRole('link', { name: /Точка невозврата$/ })).toBeVisible();
  await page.screenshot({ path: 'e2e/screenshots/02-chapter.png', fullPage: true });

  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: /^Глава 2/ })).toBeVisible();

  await page.getByRole('navigation', { name: 'Другие главы' }).getByRole('link', { name: 'Глава 3' }).click();
  await expect(page).toHaveURL(/#\/chapter\/3$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Глава 3', exact: true })).toBeVisible();
  await expect(page.getByText('Сюжетное, откроется с главы 3.')).toBeVisible();
  await page.goBack();

  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Темы' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Темы', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: /Управление и настройки/ })).toBeVisible();
});

test('a new player who picks another language reads the questions in it at once', async ({ page }) => {
  await page.goto('./');
  await page.getByLabel('English').check();
  await expect(page.getByRole('heading', { level: 1, name: 'Set up the guide' })).toBeVisible();
  await startGuide(page, 'en', 'Chapter 2');
  await expect(page.getByRole('heading', { level: 1, name: /^Chapter 2/ })).toBeVisible();
});

test('another language moves nothing on the first question, whose button the finger is on', async ({ page }) => {
  // Without motion the screen stands in its place at once.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 412, height: 839 });
  await page.goto('./#/welcome');
  const readBoxes = async () => ({
    language: await page.getByRole('radio').first().locator('xpath=ancestor::fieldset').boundingBox(),
    actions: await page.locator('.kit-step-actions').boundingBox(),
  });
  await page.getByLabel('Русский').check();
  const russian = await readBoxes();
  await page.getByLabel('English').check();
  await expect(page.getByRole('heading', { level: 1, name: 'Set up the guide' })).toBeVisible();
  expect(await readBoxes()).toEqual(russian);
});

test.describe('on a slow network', () => {
  // WebKit does not route requests of a page a service worker controls, so the worker stays off for this check.
  test.use({ serviceWorkers: 'block' });

  for (const width of [320, 412]) {
    test(`the chapters come and move nothing on the first question, ${width} px wide`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.setViewportSize({ width, height: 839 });
      let letBundleThrough = () => {};
      const isAllowed = new Promise<void>((resolve) => {
        letBundleThrough = resolve;
      });
      await page.route('**/bundle/**', async (route) => {
        await isAllowed;
        await route.continue();
      });
      await page.goto('./#/welcome');
      const readTops = () =>
        page
          .locator('.kit-pager :is(fieldset:first-of-type, .kit-step-actions), .app-layout-footer')
          .evaluateAll((found) =>
            found
              .filter((element) => !element.closest('[inert]'))
              .map((element) => element.getBoundingClientRect().top),
          );
      await expect(page.getByRole('button', { name: 'Дальше' })).toBeVisible();
      await expect(page.getByLabel('Глава 5')).toHaveCount(0);
      const tops = await readTops();
      expect(tops).toHaveLength(3);
      letBundleThrough();
      await expect(page.getByLabel('Глава 5')).toBeAttached();
      expect(await readTops()).toEqual(tops);
    });
  }
});

test('a finger turns the first questions both ways', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium lets a test send a real drag of the finger.');
  await page.goto('./#/welcome');
  await expect(page.getByText('Шаг 1 из 3')).toBeVisible();
  const finger = await page.context().newCDPSession(page);
  const swipe = (distance: number) =>
    finger.send('Input.synthesizeScrollGesture', { x: 200, y: 200, xDistance: distance, speed: 2000 });
  const title = page.getByRole('heading', { level: 1 });
  await swipe(-260);
  await expect(title).toHaveText('Где вы сейчас в сюжете?');
  await swipe(-260);
  await expect(title).toHaveText('Что делать со спойлерами?');
  await swipe(260);
  await expect(title).toHaveText('Где вы сейчас в сюжете?');
});

test('a mission of the chapter says when it is gone and what is known about it', async ({ page }) => {
  await page.goto('./#/welcome');
  await startGuide(page, 'ru', 'Глава 1');
  // Only the next few missions stand on home until the player asks for all.
  await page.getByRole('button', { name: /^Показать все миссии/ }).click();
  await page
    .getByRole('list', { name: 'Миссии' })
    .getByRole('link', { name: /Можно упустить$/ })
    .first()
    .click();
  await expect(page).toHaveURL(/#\/mission\//);
  await expect(page.getByRole('term').filter({ hasText: 'Пропадает' })).toBeVisible();
  await expect(page.getByRole('article').first()).toBeVisible();
  await page.screenshot({ path: 'e2e/screenshots/06-mission.png', fullPage: true });
});

test('a launch from Telegram with its parameters in the hash opens the app, not the missing-page screen', async ({
  page,
}) => {
  await page.goto('./#tgWebAppData=query_id%3Dtest&tgWebAppVersion=8.0&tgWebAppPlatform=web');
  await expect(page.getByRole('heading', { level: 1, name: 'Настроим справочник', exact: true })).toBeVisible();
  await expect(page.getByText('Такой страницы нет')).toHaveCount(0);
});

test('after the story home leads to money after the story, the way to 100% and every chapter', async ({ page }) => {
  await page.goto('./#/welcome');
  await startGuide(page, 'ru', 'Сюжет пройден');
  await expect(page.getByRole('heading', { level: 1, name: 'После сюжета' })).toBeVisible();
  // Both topics are named in the app by id, so a renamed topic would vanish from here without this check.
  await expect(page.getByRole('link', { name: /^Деньги после сюжета/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /^100%/ })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Главы' }).getByRole('listitem')).toHaveCount(5);
});

// What a phone leaves the app inside Telegram, from the smallest one still in use to a tall one, and a desktop window.
for (const size of [
  { width: 320, height: 568 },
  { width: 360, height: 560 },
  { width: 390, height: 664 },
  { width: 412, height: 839 },
  { width: 440, height: 740 },
]) {
  for (const [language, chapter] of [
    ['ru', 'Глава 5'],
    ['en', 'Chapter 5'],
  ] as const) {
    test(`every first question fits ${size.width}x${size.height} without scrolling, in ${language}`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await page.goto('./#/welcome');
      await page.getByLabel(language === 'ru' ? 'Русский' : 'English').check();
      const next = page.getByRole('button', { name: /^(Дальше|Next|Начать|Start)$/ });
      for (const step of [1, 2, 3]) {
        await expect(page.getByText(new RegExp(`(Шаг|Step) ${step} `))).toBeVisible();
        if (step === 2) await expect(page.getByLabel(chapter)).toBeAttached();
        const readHiddenHeight = () =>
          page.evaluate(() => {
            const { scrollHeight, clientHeight } = document.documentElement;
            return scrollHeight - clientHeight;
          });
        // A screen that rises into its place hangs over the edge for a moment.
        await expect.poll(readHiddenHeight, `step ${step}`).toBe(0);
        await expect(next).toBeInViewport({ ratio: 1 });
        if (step < 3) await next.click();
      }
    });
  }
}
