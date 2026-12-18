import { expect, test } from '@playwright/test';

test('settings lead to the sources, patches and about pages', async ({ page }) => {
  await page.goto('./#/welcome');
  await page.getByRole('button', { name: 'Начать' }).click();
  await page.goto('./#/settings');
  const pages = page.getByRole('list', { name: 'О справочнике' });
  await pages.getByRole('link', { name: 'Источники' }).click();
  // NiaDB asked for a link from the app, so the real bundle has to name it among the fan bases.
  await expect(page.getByRole('list', { name: 'Фанатские базы' }).getByRole('link', { name: 'NiaDB' })).toBeVisible();
  await page.screenshot({ path: 'e2e/screenshots/13-sources.png', fullPage: true });
  await page.goBack();
  await pages.getByRole('link', { name: 'Обновления игры' }).click();
  await expect(page.getByText(/^Факты сверены по обновлению/)).toBeVisible();
  await page.goBack();
  await pages.getByRole('link', { name: 'О проекте' }).click();
  await expect(page.getByRole('region', { name: 'Политика приватности' })).toBeVisible();
  await page.screenshot({ path: 'e2e/screenshots/14-about.png', fullPage: true });
});

test('reset deletes the answers and the guide asks again after a reload', async ({ page }) => {
  await page.goto('./#/welcome');
  await page.getByRole('button', { name: 'Начать' }).click();
  await page.goto('./#/settings');
  await page.getByRole('button', { name: 'Сбросить прогресс' }).click();
  await page.getByRole('button', { name: 'Да, сбросить' }).click();
  await expect(page).toHaveURL(/#\/welcome$/);
  await page.reload();
  await page.goto('./#/settings');
  await expect(page).toHaveURL(/#\/welcome$/);
});
