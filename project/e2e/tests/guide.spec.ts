import { expect, type Locator, test } from '@playwright/test';

import { buildStoredSettings, SETTINGS_KEY } from './storedSettings';

// How much of a bar is painted, from 0 to 1: the fill slides, so its right edge is what the player sees.
async function measureFilledShare(bar: Locator): Promise<number> {
  const track = await bar.boundingBox();
  const fill = await bar.locator('.kit-progress-bar-fill').boundingBox();
  return track && fill ? (fill.x + fill.width - track.x) / track.width : -1;
}

test('a guide opens from the chapter, keeps its ticked steps and shows its place on the map', async ({ page }) => {
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), {
    key: SETTINGS_KEY,
    value: buildStoredSettings('ru', 1, 'my-chapter'),
  });
  await page.goto('./#/');
  // A guide whose place has a spot on the map.
  await page
    .getByRole('region', { name: 'Успеть до конца главы' })
    .getByRole('link', { name: 'Принесите Ширли ром' })
    .click();
  await expect(page).toHaveURL(/#\/guide\/bring-shirley-rum$/);
  const steps = page.getByRole('list', { name: 'Что делать' }).getByRole('button');
  await steps.first().click();
  await expect(steps.first()).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText(/^1 из \d+ шаг/)).toBeVisible();
  const bar = page.getByRole('region', { name: 'Что делать' }).locator('.kit-progress-bar');
  const stepCount = await steps.count();
  await expect.poll(() => measureFilledShare(bar)).toBeCloseTo(1 / stepCount, 2);
  await page.screenshot({ path: 'e2e/screenshots/18-guide.png', fullPage: true });
  await page.reload();
  await expect(steps.first()).toHaveAttribute('aria-pressed', 'true');
  await expect(steps.nth(1)).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('link', { name: 'Показать на карте' }).click();
  await expect(page.getByRole('region', { name: 'Выбранная точка' })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/#\/guide\//);
});

test('every guide of the bundle fits a narrow phone', async ({ page, request }) => {
  // It opens more than a hundred screens, and the list grows with the data.
  test.slow();
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), {
    key: SETTINGS_KEY,
    value: buildStoredSettings('ru', 'done', 'all'),
  });
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#/');
  const bundleUrl = new URL('bundle/', page.url());
  const manifest = await (await request.get(new URL('manifest.json', bundleUrl).href)).json();
  const { guides } = await (await request.get(new URL(manifest.files.ru, bundleUrl).href)).json();
  expect(guides.length).toBeGreaterThan(0);
  const wide: string[] = [];
  for (const { id, title } of guides) {
    await page.goto(`./#/guide/${id}`);
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    if (overflow > 0) wide.push(id);
  }
  expect(wide).toEqual([]);
});
