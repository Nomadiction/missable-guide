import { expect, test, type Locator, type Page } from '@playwright/test';

import { buildStoredSettings, SETTINGS_KEY } from './storedSettings';

// WCAG 2.5.8 asks 24 by 24 px for a target that stands on its own.
const MIN_TARGET_PX = 24;
// The "good" limit of Core Web Vitals for layout shift.
const CLS_LIMIT = 0.1;

async function heightOf(target: Locator) {
  const box = await target.boundingBox();
  return box?.height ?? 0;
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), {
    key: SETTINGS_KEY,
    value: buildStoredSettings('ru', 2, 'my-chapter'),
  });
});

test('a radio label is a target of its own, as tall as its row', async ({ page }) => {
  await page.goto('./#/settings');
  const label = page.locator('label', { hasText: 'Глава 2' });
  await expect(label).toBeVisible();
  const labelHeight = await heightOf(label);
  expect(labelHeight).toBeGreaterThanOrEqual(MIN_TARGET_PX);
  expect(labelHeight).toBe(await heightOf(page.locator('.kit-choice', { has: label })));
});

test('the lone way home on a missing page is tall enough to tap', async ({ page }) => {
  await page.goto('./#/no-such-screen');
  const home = page.getByRole('link', { name: 'На главную' });
  await expect(home).toBeVisible();
  expect(await heightOf(home)).toBeGreaterThanOrEqual(MIN_TARGET_PX);
});

test('a skeleton inside a screen leaves the footer in place', async ({ page }) => {
  // The kit shows a part-of-screen skeleton for good, so a footer hidden by any skeleton would never come back here.
  await page.goto('./#/kit');
  await expect(page.getByRole('status', { name: 'Loading example' })).toBeVisible();
  await expect(page.getByRole('contentinfo')).toBeVisible();
});

test.describe('with the guide file slow to come', () => {
  // A service worker answers the guide file itself, past page.route, so the delay would not happen.
  test.use({ serviceWorkers: 'block' });

  test.beforeEach(async ({ page, browserName }) => {
    // WebKit has no Layout Instability API, so the observer would record nothing and the check could not fail.
    test.skip(browserName === 'webkit', 'WebKit does not report layout shifts');
    await page.route('**/bundle/**', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 800));
      await route.continue();
    });
    await page.addInitScript(() => {
      const shifts: number[] = [];
      const record = (entries: PerformanceEntryList) => {
        for (const entry of entries as unknown as { value: number; hadRecentInput: boolean }[]) {
          if (!entry.hadRecentInput) {
            shifts.push(entry.value);
          }
        }
      };
      const observer = new PerformanceObserver((list) => record(list.getEntries()));
      observer.observe({ type: 'layout-shift', buffered: true });
      // Entries reach the callback later than the shift, so the sum first takes what is still queued.
      (window as unknown as LayoutShiftLog).sumLayoutShifts = () => {
        record(observer.takeRecords());
        return shifts.reduce((sum, value) => sum + value, 0);
      };
    });
  });

  test('settings do not jump when the form comes', async ({ page }) => {
    await page.goto('./#/settings');
    await expect(page.getByRole('group', { name: 'Размер текста' })).toBeVisible();
    expect(await sumLayoutShifts(page)).toBeLessThan(CLS_LIMIT);
  });

  // The screens a returning player opens first, each waiting for the guide file.
  const DATA_SCREENS = ['chapter/2', 'map', 'progress'];
  for (const path of DATA_SCREENS) {
    test(`${path} does not jump when the guide file comes`, async ({ page }) => {
      await page.goto(`./#/${path}`);
      // Seen first, so the check below covers the moment the data replaces it.
      const skeleton = page.getByRole('status', { name: /^Загружаем/ });
      await expect(skeleton.first()).toBeVisible();
      await expect(page.getByRole('contentinfo')).toBeHidden();
      await expect(skeleton).toHaveCount(0);
      await expect(page.getByRole('contentinfo')).toBeVisible();
      expect(await sumLayoutShifts(page)).toBeLessThan(CLS_LIMIT);
    });
  }
});

interface LayoutShiftLog {
  sumLayoutShifts: () => number;
}

async function sumLayoutShifts(page: Page): Promise<number> {
  return page.evaluate(() => (window as unknown as LayoutShiftLog).sumLayoutShifts());
}
