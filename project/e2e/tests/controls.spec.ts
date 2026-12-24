import { expect, test } from '@playwright/test';

import { startGuide } from './startGuide';

test('controls, game settings and cheat codes open from the controls group', async ({ page }) => {
  await page.goto('./#/welcome');
  await startGuide(page);
  await page.goto('./#/group/controls');
  await page.getByRole('list', { name: 'Таблицы' }).getByRole('link', { name: 'Управление' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Пешком' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Общее' })).toBeVisible();
  await page.screenshot({ path: 'e2e/screenshots/07-controls.png', fullPage: true });
  await page.getByLabel('Classic').click();
  await expect(page).toHaveURL(/scheme=classic/);
  await expect(page.getByRole('list', { name: 'Пешком' }).getByRole('listitem')).toHaveCount(5);

  await page.goto('./#/game-settings');
  await expect(page.getByRole('region', { name: 'Control Scheme' })).toBeVisible();
  await page.screenshot({ path: 'e2e/screenshots/08-game-settings.png', fullPage: true });

  await page.goto('./#/cheats');
  await expect(page.getByText('Включённый код до конца сессии отключает трофеи.')).toBeVisible();
  // These facts are named by id in the app, so a renamed fact would vanish from here without this check.
  const howTo = page.getByRole('region', { name: 'Как вводить' }).getByRole('article');
  await expect(howTo).toHaveCount(3);
  await expect(howTo.first()).toContainText('крестовин');
  // Direct items only: a disputed code carries its own list of marks.
  await expect(page.getByRole('list', { name: 'Коды' }).locator(':scope > li')).toHaveCount(61);
  // One screen of it: the whole list of codes comes close to the picture size WebKit can save.
  await page.screenshot({ path: 'e2e/screenshots/09-cheats.png' });
});
