import { expect, type Page, test } from '@playwright/test';

import { buildStoredSettings, SETTINGS_KEY } from './storedSettings';

// A tall Android phone: short screens leave the most empty space below their content on it.
const TALL_PHONE = { width: 412, height: 839 };
// Enough presses to walk every control of the longest screen checked below.
const TAB_PRESSES = 60;
// The tabs float, but a wider gap would read as tabs that came loose from the edge.
const MAX_TABS_GAP = 16;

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
  test(`the section tabs float just above the bottom edge of the short screen ${path}`, async ({ page }) => {
    await openAsReturningPlayer(page, path);
    const tabs = await page.getByRole('navigation', { name: 'Разделы' }).boundingBox();
    if (!tabs) throw new Error('The section tabs are not on the screen');
    const gap = TALL_PHONE.height - (tabs.y + tabs.height);
    expect(gap).toBeGreaterThan(0);
    expect(gap).toBeLessThanOrEqual(MAX_TABS_GAP);
  });
}

for (const path of ['#/settings', '#/progress', '#/topic/chapter-1-money']) {
  test(`keyboard focus on ${path} is never hidden whole above the screen or under the notices or tabs`, async ({
    page,
  }) => {
    await openAsReturningPlayer(page, path);
    const hidden: string[] = [];
    for (let press = 0; press < TAB_PRESSES; press += 1) {
      await page.keyboard.press('Tab');
      const verdict = await page.evaluate(() => {
        const focused = document.activeElement;
        const notices = document.querySelector('.app-layout-notices');
        const tabs = document.querySelector('.app-layout-tabs');
        if (!focused || !tabs || tabs.contains(focused)) return null;
        const box = focused.getBoundingClientRect();
        const isUnderTabs = box.top >= tabs.getBoundingClientRect().top;
        const isAboveSight = box.bottom <= Math.max(0, notices?.getBoundingClientRect().bottom ?? 0);
        return isUnderTabs || isAboveSight ? (focused.textContent ?? focused.tagName).trim().slice(0, 40) : null;
      });
      if (verdict) hidden.push(verdict);
    }
    expect(hidden).toEqual([]);
  });
}

test('the round buttons over the screen stay inside the narrowest phone width', async ({ page }) => {
  await openAsReturningPlayer(page, '#/settings');
  // 320 px is the CSS width of the smallest iPhone SE.
  await page.setViewportSize({ width: 320, height: 640 });
  const links = await page.locator('.app-layout-header a').all();
  expect(links.length).toBeGreaterThan(0);
  for (const link of links) {
    const box = await link.boundingBox();
    expect(box?.x).toBeGreaterThanOrEqual(0);
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(320);
  }
});
