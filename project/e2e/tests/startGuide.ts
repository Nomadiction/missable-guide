import { expect, type Page } from '@playwright/test';

const WORDS = {
  ru: { next: 'Дальше', start: 'Начать' },
  en: { next: 'Next', start: 'Start' },
};

// Walks the first-launch questions, keeping the answers offered except the place in the story when one is named.
export async function startGuide(page: Page, language: 'ru' | 'en' = 'ru', storyAnswer?: string) {
  const { next, start } = WORDS[language];
  await page.getByRole('button', { name: next }).click();
  if (storyAnswer) {
    const answer = page.getByLabel(storyAnswer, { exact: true });
    // While the row of questions slides, the driver would scroll it itself to reach the answer and turn it back. An
    // answer by the left edge is in sight before the row stops, so the whole question has to be in its place.
    const question = page.locator('.kit-pager-step').filter({ has: answer });
    await expect.poll(async () => Math.abs((await question.boundingBox())?.x ?? Infinity)).toBeLessThan(1);
    await answer.check();
  }
  await page.getByRole('button', { name: next }).click();
  await page.getByRole('button', { name: start }).click();
  await expect(page).not.toHaveURL(/#\/welcome$/);
}
