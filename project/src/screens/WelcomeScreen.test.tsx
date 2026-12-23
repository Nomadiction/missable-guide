import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { installFakeBundleServer, type FakeBundleServer } from '../test/fakeBundleServer';
import { SETTINGS_KEY } from '../libs/settings/constants/settingsKey';
import { MAIN_FILE_RU } from '../test/fixtures/bundleFixture';
import { CHAPTER_TWO } from '../test/fixtures/settingsFixture';
import { createMemoryStorage } from '../test/memoryStorage';
import { renderAppAt } from '../test/renderAppAt';

describe('first launch', () => {
  let server: FakeBundleServer;

  beforeEach(() => {
    server = installFakeBundleServer();
  });

  it('sends a new player to the three questions and then to their chapter', async () => {
    const { router, storage, user } = renderAppAt('/topic/money-ch2', null);
    const heading = await screen.findByRole('heading', { level: 1, name: 'Set up the guide' });
    // Focus moves in an effect that can run a moment after the heading is in the document.
    await waitFor(() => expect(heading).toHaveFocus());
    expect(router.state.location.pathname).toBe('/welcome');
    // Search and settings would only lead back here before the first answers.
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();

    const chapter = await screen.findByRole('group', { name: 'Where are you in the story?' });
    await user.click(within(chapter).getByLabelText('Chapter 3'));
    await user.click(screen.getByLabelText('Show everything'));
    await user.click(screen.getByRole('button', { name: 'Start' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Глава 3: название' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
    expect(JSON.parse(storage.values.get(SETTINGS_KEY) ?? '')).toEqual({
      language: 'en',
      chapter: 3,
      spoilerMode: 'all',
    });
  });

  it('speaks the picked language at once, keeps the other answers and stores nothing before the start', async () => {
    const { storage, user } = renderAppAt('/welcome', null);
    await user.click(await screen.findByLabelText('Chapter 3'));
    await user.click(screen.getByLabelText('Русский'));
    expect(screen.getByRole('heading', { level: 1, name: 'Настроим справочник' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Начать' })).toBeInTheDocument();
    expect(screen.getByLabelText('Глава 3')).toBeChecked();
    expect(document.documentElement).toHaveAttribute('lang', 'ru');
    expect(storage.values.has(SETTINGS_KEY)).toBe(false);
    // The form asks for nothing in the new language, so a failed load cannot replace it.
    expect(server.requests).not.toContain(MAIN_FILE_RU);
    await user.click(screen.getByLabelText('English'));
    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument();
  });

  it('offers every chapter of the guide, before the story and after it', async () => {
    renderAppAt('/welcome', null);
    const chapter = await screen.findByRole('group', { name: 'Where are you in the story?' });
    expect(
      within(chapter)
        .getAllByRole('radio')
        .map((radio) => radio.parentElement?.textContent),
    ).toEqual(['Not started yet', 'Chapter 1', 'Chapter 2', 'Chapter 3', 'Chapter 4', 'Story finished']);
  });

  it('marks each language name with its own language, so a screen reader reads "Русский" in Russian', async () => {
    renderAppAt('/welcome', null);
    const language = await screen.findByRole('group', { name: 'Language' });
    expect(within(language).getByText('Русский')).toHaveAttribute('lang', 'ru');
    expect(within(language).getByText('English')).toHaveAttribute('lang', 'en');
  });

  it('sends a player who already answered home instead of offering to answer again', async () => {
    const { router } = renderAppAt('/welcome', { language: 'ru', chapter: 2, spoilerMode: 'my-chapter' });
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(screen.queryByRole('button', { name: 'Начать' })).not.toBeInTheDocument();
  });

  it('offers a retry, not the questions, when the stored answers cannot be read, so a save cannot erase them', async () => {
    let failRead = true;
    const storage = createMemoryStorage({ [SETTINGS_KEY]: JSON.stringify(CHAPTER_TWO) });
    const read = storage.getItem;
    storage.getItem = (key) => (failRead ? Promise.reject(new Error('timeout')) : read(key));
    const { router, user } = renderAppAt('/welcome', CHAPTER_TWO, storage);
    expect(await screen.findByRole('alert')).toHaveTextContent('Your settings could not be read.');
    expect(screen.queryByRole('button', { name: 'Start' })).not.toBeInTheDocument();

    failRead = false;
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(storage.values.get(SETTINGS_KEY)).toBe(JSON.stringify(CHAPTER_TWO));
  });
});
