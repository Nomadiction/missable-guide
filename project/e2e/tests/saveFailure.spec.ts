import { expect, test } from '@playwright/test';

import { setTopInset } from './setTopInset';
import { buildStoredSettings, SETTINGS_KEY } from './storedSettings';

test('a mark that was not saved leaves search and settings within reach', async ({ page }) => {
  await setTopInset(page, 46);
  await page.addInitScript(
    ({ key, value }) => {
      localStorage.setItem(key, value);
      Storage.prototype.setItem = () => {
        throw new DOMException('full', 'QuotaExceededError');
      };
    },
    { key: SETTINGS_KEY, value: buildStoredSettings('ru', 1, 'my-chapter') },
  );
  await page.goto('./#/guide/bring-shirley-rum');
  await page.getByRole('list', { name: 'Что делать' }).getByRole('button').first().click();
  await expect(page.getByRole('button', { name: 'Повторить' })).toBeVisible();
  // A click lands only on what nothing covers, so each of the two proves the notice is not over it.
  await page.getByRole('link', { name: 'Поиск' }).click();
  await expect(page).toHaveURL(/#\/search$/);
  await page.getByRole('link', { name: 'Настройки' }).click();
  await expect(page).toHaveURL(/#\/settings$/);
  await expect(page.getByRole('button', { name: 'Повторить' })).toBeVisible();
});
