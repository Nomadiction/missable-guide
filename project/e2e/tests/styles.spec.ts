import { expect, test } from '@playwright/test';

import { buildStoredSettings, SETTINGS_KEY } from './storedSettings';

// A request the service worker makes does not pass the routes of the page.
test.use({ serviceWorkers: 'block' });

test('the screens keep their look when the network drops the styles once', async ({ page }) => {
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), {
    key: SETTINGS_KEY,
    value: buildStoredSettings('ru', 2, 'my-chapter'),
  });
  let dropped = 0;
  await page.route('**/assets/index-*.css', async (route) => {
    if (dropped === 0) {
      dropped += 1;
      await route.abort('connectionreset');
      return;
    }
    await route.continue();
  });
  await page.goto('./#/chapter/2');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(dropped).toBe(1);
  // Without the styles this row of links scrolls away with the page.
  await expect(page.getByRole('navigation', { name: 'Разделы' })).toHaveCSS('position', 'sticky');
});
