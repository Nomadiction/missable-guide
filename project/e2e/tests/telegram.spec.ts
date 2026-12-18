import { expect, test } from '@playwright/test';

import { buildLaunchHash, CLOUD_PREFIX, installFakeTelegram, SILENT_CLOUD_KEY, UNANSWERED_KEY } from './fakeTelegram';
import { buildStoredSettings, SETTINGS_KEY } from './storedSettings';

const CHAPTER_ONE_EN = buildStoredSettings('en', 1, 'my-chapter');

test('a launch from an English Telegram asks in English and keeps the answers in CloudStorage', async ({ page }) => {
  await installFakeTelegram(page);
  await page.goto(`./${buildLaunchHash({ languageCode: 'en' })}`);
  await expect(page.getByRole('heading', { level: 1, name: 'Set up the guide', exact: true })).toBeVisible();
  await page.getByRole('group', { name: 'Where are you in the story?' }).getByLabel('Chapter 1').check();
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByRole('heading', { level: 1, name: /^Chapter 1/ })).toBeVisible();

  const stored = await page.evaluate(
    ({ prefix, key }) => ({ cloud: localStorage.getItem(prefix + key), browser: localStorage.getItem(key) }),
    { prefix: CLOUD_PREFIX, key: SETTINGS_KEY },
  );
  expect(JSON.parse(stored.cloud ?? 'null')).toMatchObject({ language: 'en', chapter: 1 });
  expect(stored.browser).toBeNull();

  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: /^Chapter 1/ })).toBeVisible();
});

test('the app mounts every part of the SDK it asks for, the viewport included', async ({ page }) => {
  await installFakeTelegram(page, { [SETTINGS_KEY]: CHAPTER_ONE_EN });
  await page.goto(`./${buildLaunchHash({ languageCode: 'en' })}`);
  await expect(page.getByRole('heading', { level: 1, name: /^Chapter 1/ })).toBeVisible();
  // The viewport binds its CSS variables only after the safe areas and the viewport itself have answered.
  await expect
    .poll(() =>
      page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--tg-viewport-height')),
    )
    .not.toBe('');
  expect(await page.evaluate((key) => (window as unknown as Record<string, string[]>)[key], UNANSWERED_KEY)).toEqual(
    [],
  );
});

test('a startapp link opens the screen it names, in the language of the stored settings', async ({ page }) => {
  await installFakeTelegram(page, { [SETTINGS_KEY]: CHAPTER_ONE_EN });
  await page.goto(`./${buildLaunchHash({ languageCode: 'ru', startParam: 'mission_gone-fishing' })}`);
  await expect(page).toHaveURL(/#\/mission\/gone-fishing$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Gone Fishing', exact: true })).toBeVisible();
  // The mission's title is the same in both languages, so the page language shows which settings won.
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.screenshot({ path: 'e2e/screenshots/12-startapp-mission-en.png', fullPage: true });
});

test('a startapp link of a kind this build does not know opens the start', async ({ page }) => {
  await installFakeTelegram(page, { [SETTINGS_KEY]: CHAPTER_ONE_EN });
  await page.goto(`./${buildLaunchHash({ languageCode: 'en', startParam: 'trophy_gold' })}`);
  await expect(page.getByRole('heading', { level: 1, name: /^Chapter 1/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'This page does not exist' })).toHaveCount(0);
});

test('a bookmark is kept in CloudStorage and is still there after the app is opened again', async ({ page }) => {
  await installFakeTelegram(page, { [SETTINGS_KEY]: CHAPTER_ONE_EN });
  await page.goto(`./${buildLaunchHash({ languageCode: 'en', startParam: 'mission_gone-fishing' })}`);
  const toggle = page.getByRole('button', { name: 'Bookmark the mission' });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Bookmark the mission' })).toHaveAttribute('aria-pressed', 'true');
  await page.goto('./#/bookmarks');
  await expect(page.getByRole('link', { name: /^Gone Fishing/ })).toBeVisible();
});

test('settings still load from the device copy when CloudStorage does not answer', async ({ page }) => {
  await installFakeTelegram(page, { [SETTINGS_KEY]: CHAPTER_ONE_EN });
  const launch = `./${buildLaunchHash({ languageCode: 'ru' })}`;
  await page.goto(launch);
  await expect(page.getByRole('heading', { level: 1, name: /^Chapter 1/ })).toBeVisible();
  await expect(page.getByText(/^0 of \d+ done$/)).toBeVisible();
  // Telegram does not answer a read without a network, so after its timeout the app opens the copy of the first
  // launch: English as stored, and the empty marks without a read error.
  await page.evaluate((key) => localStorage.setItem(key, '1'), SILENT_CLOUD_KEY);
  await page.goto('about:blank');
  await page.goto(launch);
  await expect(page.getByRole('heading', { level: 1, name: /^Chapter 1/ })).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText(/^0 of \d+ done$/)).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole('alert')).toHaveCount(0);
});
