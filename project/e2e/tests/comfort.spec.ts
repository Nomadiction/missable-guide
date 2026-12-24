import { expect, type Page, test } from '@playwright/test';

import { buildStoredSettings, SETTINGS_KEY } from './storedSettings';

const PHONE = { width: 390, height: 664 };

async function openAsPlayer(page: Page, path: string) {
  await page.setViewportSize(PHONE);
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), {
    key: SETTINGS_KEY,
    value: buildStoredSettings('ru', 1, 'my-chapter'),
  });
  await page.goto(`./${path}`);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('status', { name: /^Загружаем/ })).toHaveCount(0);
}

const readScroll = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

test('a screen opens at its top, and going back returns to the same place of the list', async ({ page }) => {
  await openAsPlayer(page, '#/plan');
  const link = page.getByRole('list', { name: 'Полные списки' }).getByRole('link', { name: 'Все трофеи' });
  await link.scrollIntoViewIfNeeded();
  const left = await readScroll(page);
  expect(left).toBeGreaterThan(0);
  await link.click();
  await expect(page.getByRole('heading', { level: 1, name: 'Трофеи', exact: true })).toBeVisible();
  await expect.poll(() => readScroll(page)).toBe(0);
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1, name: 'План на 100% и платину' })).toBeVisible();
  await expect.poll(async () => Math.abs((await readScroll(page)) - left)).toBeLessThanOrEqual(1);
});

test('a filter changes the list and leaves the screen where it was', async ({ page }) => {
  // Without motion the screen stands in its place at once, so the card is not measured while it still rises.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openAsPlayer(page, '#/progress');
  const card = page.getByRole('button', { name: /^Фламинго с кокаином/ });
  await card.scrollIntoViewIfNeeded();
  const before = await card.boundingBox();
  await card.click();
  await expect(page).toHaveURL(/open=flamingos/);
  await expect(card).toHaveAttribute('aria-expanded', 'true');
  const after = await card.boundingBox();
  expect(Math.abs((after?.y ?? Infinity) - (before?.y ?? 0))).toBeLessThanOrEqual(1);
});

test('a mark made by mistake is taken back from the bottom of the screen', async ({ page }) => {
  await openAsPlayer(page, '#/progress');
  const card = page.getByRole('region', { name: 'Фламинго с кокаином' });
  await card.getByRole('button', { name: /^\+1/ }).click();
  await expect(card).toContainText('1 из 100');
  const undo = page.getByRole('button', { name: 'Отменить' });
  // Over the tabs, where a thumb reaches it and it covers none of them.
  const [button, tabs] = [await undo.boundingBox(), await page.locator('.app-layout-tabs').boundingBox()];
  expect((button?.y ?? Infinity) + (button?.height ?? 0)).toBeLessThanOrEqual(tabs?.y ?? 0);
  await undo.click();
  await expect(card).toContainText('0 из 100');
  await expect(undo).toHaveCount(0);
});

test('the plate under the open tab stands under its icon', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openAsPlayer(page, '#/map');
  for (const name of ['Глава', 'Карта', 'Темы', 'Прогресс']) {
    const tab = page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name, exact: true });
    await tab.click();
    await expect(tab).toHaveAttribute('aria-current', 'page');
    const gap = await tab.evaluate((link) => {
      const bar = link.closest('.app-layout-tabs') as HTMLElement;
      const plate = getComputedStyle(bar, '::before');
      const barBox = bar.getBoundingClientRect();
      const left = barBox.left + bar.clientLeft + new DOMMatrix(plate.transform).m41;
      const icon = (link.querySelector('svg') as SVGElement).getBoundingClientRect();
      return {
        x: Math.abs(left + parseFloat(plate.width) / 2 - (icon.left + icon.width / 2)),
        y: Math.abs(
          barBox.top +
            bar.clientTop +
            parseFloat(plate.top) +
            parseFloat(plate.height) / 2 -
            (icon.top + icon.height / 2),
        ),
      };
    });
    expect(gap.x, name).toBeLessThanOrEqual(2);
    expect(gap.y, name).toBeLessThanOrEqual(2);
  }
});

test('the marks travel to another account by a code', async ({ page, browser }) => {
  await page.addInitScript(() => localStorage.setItem('missions_v1', '["gone-fishing"]'));
  await openAsPlayer(page, '#/settings');
  await page.getByRole('button', { name: 'Перенести отметки на другой аккаунт' }).click();
  // No permission is asked for the clipboard here, so whichever way the engine takes, the code reaches the player.
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('denied')) } });
  });
  await page.getByRole('button', { name: 'Скопировать код' }).click();
  const code = await page.getByLabel('Ваш код').inputValue();
  expect(code).toMatch(/^GP1\./);

  const context = await browser.newContext();
  const other = await context.newPage();
  await openAsPlayer(other, '#/settings');
  await other.getByRole('button', { name: 'Перенести отметки на другой аккаунт' }).click();
  await other.getByLabel('Код с другого аккаунта').fill(code);
  await other.getByRole('button', { name: 'Добавить отметки' }).click();
  await expect(other.getByText(/^Готово, отметок в коде: 1\./)).toBeVisible();
  await expect.poll(() => other.evaluate(() => localStorage.getItem('missions_v1'))).toBe('["gone-fishing"]');
  await context.close();
});
