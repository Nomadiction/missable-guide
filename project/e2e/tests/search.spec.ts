import { expect, test } from '@playwright/test';

test('search finds topics and facts and keeps the query in the address', async ({ page }) => {
  await page.goto('./#/welcome');
  await page.getByRole('button', { name: 'Начать' }).click();
  await page.getByRole('link', { name: 'Поиск' }).click();
  // Before the story every starter topic of the real guide is open, so all six are links.
  await expect(page.getByRole('list', { name: 'С чего начать' }).getByRole('link')).toHaveCount(6);
  await page.getByLabel('Что найти').fill('медитац');
  await expect(page).toHaveURL(/q=/);
  await expect(page.getByRole('region', { name: 'Факты' }).getByRole('article').first()).toBeVisible();
  // One screen of it: the whole list of found facts outgrows the picture size WebKit can save.
  await page.screenshot({ path: 'e2e/screenshots/05-search.png' });

  // A slip of the finger still finds it, and the player is told the match is a guess.
  await page.getByLabel('Что найти').fill('мидитация');
  await expect(page.getByRole('status').filter({ hasText: 'Точного совпадения нет.' })).toBeVisible();
  await expect(
    page
      .getByRole('region', { name: 'Места' })
      .or(page.getByRole('region', { name: 'Точки' }))
      .first(),
  ).toBeVisible();

  await page.getByLabel('Что найти').fill('ыыыыы');
  await expect(page.getByText('По запросу "ыыыыы" ничего нет.')).toBeVisible();
});

test('a found section opens its topic narrowed to that section', async ({ page }) => {
  await page.goto('./#/welcome');
  await page.getByRole('button', { name: 'Начать' }).click();
  await page.getByRole('link', { name: 'Поиск' }).click();
  await page.getByLabel('Что найти').fill('гонки');
  await page.getByRole('list', { name: 'Разделы тем' }).getByRole('link', { name: 'Гонки Активности' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Активности' })).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Гонки' })).toBeChecked();
});

test('search keeps every letter typed at a normal pace and an edit in the middle of a word', async ({ page }) => {
  await page.goto('./#/welcome');
  await page.getByRole('button', { name: 'Начать' }).click();
  await page.getByRole('link', { name: 'Поиск' }).click();
  const field = page.getByLabel('Что найти');
  // 80 ms a key is quick typing. WebKit dropped letters at this pace when the field read its value from the address.
  await field.pressSequentially('машина гараж', { delay: 80 });
  await expect(field).toHaveValue('машина гараж');
  await expect(page).toHaveURL(/q=%D0%BC%D0%B0%D1%88%D0%B8%D0%BD%D0%B0(\+|%20)%D0%B3%D0%B0%D1%80%D0%B0%D0%B6$/);
  await page.reload();
  await expect(page.getByLabel('Что найти')).toHaveValue('машина гараж');

  await field.fill('деньги');
  await field.press('ArrowLeft', { delay: 30 });
  for (let step = 0; step < 3; step += 1) await field.press('ArrowLeft');
  await field.pressSequentially('XYZ', { delay: 80 });
  await expect(field).toHaveValue('деXYZньги');
});

test('the header link to search from a filled search opens it empty', async ({ page }) => {
  await page.goto('./#/welcome');
  await page.getByRole('button', { name: 'Начать' }).click();
  await page.getByRole('link', { name: 'Поиск' }).click();
  const field = page.getByLabel('Что найти');
  await field.fill('деньги');
  await page.getByRole('banner').getByRole('link', { name: 'Поиск' }).click();
  await expect(field).toHaveValue('');
  await page.goBack();
  await expect(field).toHaveValue('деньги');
});

test('the header link empties the field even when tapped before the typed word is drawn', async ({ page }) => {
  await page.goto('./#/welcome');
  await page.getByRole('button', { name: 'Начать' }).click();
  await page.getByRole('link', { name: 'Поиск' }).click();
  const field = page.getByLabel('Что найти');
  await expect(field).toBeVisible();
  // Typed and tapped inside one task, so the page gets no turn to draw between them, as on a slow phone.
  await field.evaluate(async (input: HTMLInputElement) => {
    input.focus();
    document.execCommand('insertText', false, 'карта');
    // The router writes the address in microtasks, which run before any real tap.
    for (let turn = 0; turn < 50; turn += 1) {
      await Promise.resolve();
    }
    document.querySelector<HTMLAnchorElement>('header a[href="#/search"]')?.click();
  });
  await expect(field).toHaveValue('');
  await page.goBack();
  await expect(field).toHaveValue('карта');
});
