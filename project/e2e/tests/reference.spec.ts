import { expect, test, type Page } from '@playwright/test';

import { startGuide } from './startGuide';
import { buildStoredSettings, SETTINGS_KEY } from './storedSettings';

async function answerFirstLaunch(page: Page, chapter: string) {
  await page.goto('./#/welcome');
  await startGuide(page, 'ru', chapter);
  // The home screen is the chapter, or life after the story once it is done.
  await expect(page.getByRole('heading', { level: 1, name: /^(Глава|После сюжета)/ })).toBeVisible();
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Темы' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Темы', exact: true })).toBeVisible();
}

// Which topic holds a disputed fact changes with the data, so the bundle is asked.
async function findDisputedTopic(page: Page): Promise<string> {
  const manifest = await (await page.request.get('./bundle/manifest.json')).json();
  const data = await (await page.request.get(`./bundle/${manifest.files.ru}`)).json();
  const facts: { topic: string; spoiler: number; variants: unknown[] }[] = data.facts;
  const disputed = facts.find((fact) => fact.spoiler === 1 && fact.variants.length > 0);
  if (!disputed) {
    throw new Error('The bundle has no open fact with another version.');
  }
  return disputed.topic;
}

test('later chapters stay closed and a topic keeps its filter on reload', async ({ page }) => {
  await answerFirstLaunch(page, 'Глава 1');
  await page.getByRole('link', { name: /Сюжет и главы/ }).click();
  // A topic of a later chapter is a row without a link or a title, so its name spoils nothing.
  await expect(page.getByText(/^Сюжетная тема, откроется с главы 3\.$/).first()).toBeVisible();
  await expect(page.getByRole('link', { name: /Глава 3/ })).toHaveCount(0);
  await page.screenshot({ path: 'e2e/screenshots/03-topic-stubs.png', fullPage: true });

  await page
    .getByRole('link', { name: /^Глава 1/ })
    .first()
    .click();
  // The box follows the address, which changes a frame after the click, so check() would read it too early.
  await page.getByLabel('Только то, что можно упустить').click();
  await expect(page).toHaveURL(/missable=1/);
  await expect(page.getByLabel('Только то, что можно упустить')).toBeChecked();
  await page.reload();
  await expect(page.getByLabel('Только то, что можно упустить')).toBeChecked();
});

test('a disputed fact shows the other version and its sources on demand', async ({ page }) => {
  await answerFirstLaunch(page, 'Сюжет пройден');
  await page.goto(`./#/topic/${await findDisputedTopic(page)}`);
  const disputed = page
    .getByRole('article')
    .filter({ has: page.getByText('Спорный', { exact: true }) })
    .first();
  const otherVersion = disputed.getByText(/^Источники расходятся\. Друг(ой вариант|ие варианты):$/).locator('xpath=..');
  // The intro line is the first paragraph of the note, the other version is the next one.
  await expect(otherVersion.locator('p').nth(1)).toBeVisible();

  await disputed.getByRole('button', { name: /источник/ }).click();
  await expect(disputed.getByRole('link').first()).toBeVisible();
  // Any patch number: the line must survive the next title update. The date holds together by no-break spaces.
  await expect(disputed.getByText(/Проверено \d{1,2}\s[а-я]+\s\d{4}\sг\., обновление \d+(\.\d+)+/)).toBeVisible();
  await disputed.screenshot({ path: 'e2e/screenshots/04-disputed-card.png' });
});

test('a long topic narrows to one section and keeps it on reload', async ({ page }) => {
  await answerFirstLaunch(page, 'Глава 1');
  await page.goto('./#/topic/activities');
  await expect(page.getByRole('region', { name: 'Тир' })).toBeVisible();
  await page.screenshot({ path: 'e2e/screenshots/15-topic-sections.png' });
  await page.getByRole('radio', { name: 'Гонки' }).click();
  await expect(page).toHaveURL(/section=races/);
  await expect(page.getByRole('region', { name: 'Тир' })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('radio', { name: 'Гонки' })).toBeChecked();
  // The chip starts past the edge of a phone screen, so the row has to bring it into view. Only the page is scrolled
  // here, down to the row.
  await page.getByRole('group', { name: 'Раздел' }).scrollIntoViewIfNeeded();
  await expect(page.getByRole('radio', { name: 'Гонки' })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('region', { name: 'Гонки' }).getByRole('article').first()).toBeVisible();
});

test('a place without points tells what is known about it and leads on to the search and the map around it', async ({
  page,
}) => {
  const settings = buildStoredSettings('ru', 'done', 'all');
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [SETTINGS_KEY, settings] as const);
  await page.goto('./#/map/decor-district');
  await expect(page.getByRole('region', { name: 'Что известно' }).getByRole('article').first()).toBeVisible();
  await expect(page.getByRole('region', { name: 'По шагам' }).getByRole('article').first()).toBeVisible();
  await expect(page.locator('.tile-map')).toHaveCount(0);
  await page.getByRole('link', { name: 'Искать "Decor District"' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Поиск' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Факты' }).getByText('Decor District').first()).toBeVisible();
  await page.goBack();
  await page.getByRole('link', { name: 'Vice City на карте' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Vice City' })).toBeVisible();
  await expect(page.locator('.tile-map-marker').first()).toBeVisible();
});

test('the trophies topic names no hidden trophy until its spoiler is opened', async ({ page }) => {
  const settings = buildStoredSettings('ru', 'done', 'all');
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [SETTINGS_KEY, settings] as const);
  await page.goto('./#/topic/trophies');
  await expect(page.getByRole('heading', { level: 1, name: 'Трофеи' })).toBeVisible();
  const topic = page.getByRole('main');
  await expect(topic.getByText(/^Называет скрытый трофей/).first()).toBeVisible();
  for (const name of [
    'Personal Best',
    'Paradise Lost',
    'Ten Pin',
    'Capital Offense',
    'Challenging Tank',
    'The Lone Rider',
  ]) {
    await expect(topic).not.toContainText(name);
  }
  await topic.getByRole('button', { name: 'Показать спойлер 1', exact: true }).click();
  await expect(topic).toContainText('Personal Best');
});
