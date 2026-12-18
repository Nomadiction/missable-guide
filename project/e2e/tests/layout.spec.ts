import { expect, type Page, test } from '@playwright/test';

import { buildStoredSettings, SETTINGS_KEY } from './storedSettings';

// A tall Android phone: short screens leave the most empty space below their content on it.
const TALL_PHONE = { width: 412, height: 839 };
// Enough presses to walk every control of the longest screen checked below.
const TAB_PRESSES = 60;

async function openAsReturningPlayer(page: Page, path: string) {
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), {
    key: SETTINGS_KEY,
    value: buildStoredSettings('ru', 'done', 'all'),
  });
  await page.setViewportSize(TALL_PHONE);
  await page.goto(`./${path}`);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('status', { name: /^Загружаем/ })).toHaveCount(0);
}

for (const path of ['#/bookmarks', '#/settings/patches', '#/no-such-screen']) {
  test(`the section tabs sit on the bottom edge of the short screen ${path}`, async ({ page }) => {
    await openAsReturningPlayer(page, path);
    const tabs = await page.getByRole('navigation', { name: 'Разделы' }).boundingBox();
    if (!tabs) throw new Error('The section tabs are not on the screen');
    expect(Math.round(tabs.y + tabs.height)).toBe(TALL_PHONE.height);
  });
}

for (const path of ['#/settings', '#/progress', '#/topic/chapter-1-money']) {
  test(`keyboard focus on ${path} is never hidden whole under the sticky header or tabs`, async ({ page }) => {
    await openAsReturningPlayer(page, path);
    const hidden: string[] = [];
    for (let press = 0; press < TAB_PRESSES; press += 1) {
      await page.keyboard.press('Tab');
      const verdict = await page.evaluate(() => {
        const focused = document.activeElement;
        const header = document.querySelector('.app-layout-header');
        const tabs = document.querySelector('.app-layout-tabs');
        if (!focused || !header || !tabs || header.contains(focused) || tabs.contains(focused)) return null;
        const box = focused.getBoundingClientRect();
        const isUnderTabs = box.top >= tabs.getBoundingClientRect().top;
        const isUnderHeader = box.bottom <= header.getBoundingClientRect().bottom;
        return isUnderTabs || isUnderHeader ? (focused.textContent ?? focused.tagName).trim().slice(0, 40) : null;
      });
      if (verdict) hidden.push(verdict);
    }
    expect(hidden).toEqual([]);
  });
}

test('the header keeps the title and its links inside the narrowest phone width', async ({ page }) => {
  await openAsReturningPlayer(page, '#/settings');
  // 320 px is the CSS width of the smallest iPhone SE.
  await page.setViewportSize({ width: 320, height: 640 });
  const overflow = await page.evaluate(() => {
    const header = document.querySelector('.app-layout-header');
    return header ? header.scrollWidth - header.clientWidth : null;
  });
  expect(overflow).toBe(0);
});
