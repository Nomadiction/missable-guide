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
    // The row of questions is still sliding, and the driver would scroll it itself to reach an answer out of sight.
    await expect(answer).toBeInViewport({ ratio: 1 });
    await answer.check();
  }
  await page.getByRole('button', { name: next }).click();
  await page.getByRole('button', { name: start }).click();
  await expect(page).not.toHaveURL(/#\/welcome$/);
}
