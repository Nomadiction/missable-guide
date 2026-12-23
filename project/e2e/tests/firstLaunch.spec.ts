import { expect, test } from '@playwright/test';

test('a new player answers three questions and lands on their chapter', async ({ page }) => {
  await page.goto('./');
  await expect(page).toHaveURL(/#\/welcome$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Настроим справочник', exact: true })).toBeVisible();
  await page.getByRole('group', { name: 'Где вы сейчас в сюжете' }).getByLabel('Глава 2').check();
  await page.screenshot({ path: 'e2e/screenshots/01-welcome.png', fullPage: true });

  await page.getByRole('button', { name: 'Начать' }).click();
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
  await page.getByRole('group', { name: 'Где вы сейчас в сюжете' }).getByLabel('Глава 2').check();
  await page.getByLabel('English').check();
  await expect(page.getByRole('heading', { level: 1, name: 'Set up the guide' })).toBeVisible();
  await expect(page.getByLabel('Chapter 2')).toBeChecked();
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByRole('heading', { level: 1, name: /^Chapter 2/ })).toBeVisible();
});

test('a mission of the chapter says when it is gone and what is known about it', async ({ page }) => {
  await page.goto('./#/welcome');
  await page.getByRole('group', { name: 'Где вы сейчас в сюжете' }).getByLabel('Глава 1').check();
  await page.getByRole('button', { name: 'Начать' }).click();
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
  await page.getByRole('group', { name: 'Где вы сейчас в сюжете' }).getByLabel('Сюжет пройден').check();
  await page.getByRole('button', { name: 'Начать' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'После сюжета' })).toBeVisible();
  // Both topics are named in the app by id, so a renamed topic would vanish from here without this check.
  await expect(page.getByRole('link', { name: /^Деньги после сюжета/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /^100%/ })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Главы' }).getByRole('listitem')).toHaveCount(5);
});
