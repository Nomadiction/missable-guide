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

  it('asks one question at a time and then opens the chapter of the player', async () => {
    const { router, storage, user } = renderAppAt('/', null);
    const heading = await screen.findByRole('heading', { level: 1, name: 'Set up the guide' });
    // Focus moves in an effect that can run a moment after the heading is in the document.
    await waitFor(() => expect(heading).toHaveFocus());
    expect(router.state.location.pathname).toBe('/welcome');
    // Search and settings would only lead back here before the first answers.
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    expect(screen.getByText('Step 1 of 3')).toBeInTheDocument();
    // The next question is drawn beside this one, out of reach until its turn.
    const nextQuestion = await screen.findByRole('group', { name: 'Where are you in the story?' });
    expect(nextQuestion.closest('[inert]')).not.toBeNull();
    expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Where are you in the story?' })).toHaveFocus();
    expect(nextQuestion.closest('[inert]')).toBeNull();
    await user.click(await screen.findByLabelText('Chapter 3'));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Step 3 of 3')).toBeInTheDocument();
    expect(storage.values.has(SETTINGS_KEY)).toBe(false);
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

  it('goes on to what a friend shared once the questions are answered', async () => {
    const { router, user } = renderAppAt('/map?point=pier-card', null);
    await user.click(await screen.findByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'Start' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/map'));
    expect(router.state.location.search).toBe('?point=pier-card');
  });

  it('keeps every answer on the way back and forward between the questions', async () => {
    const { user } = renderAppAt('/welcome', null);
    await user.click(await screen.findByRole('button', { name: 'Next' }));
    await user.click(await screen.findByLabelText('Chapter 3'));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByLabelText('Show everything'));
    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(await screen.findByLabelText('Chapter 3')).toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByLabelText('Show everything')).toBeChecked();
  });

  it('says what the picked spoiler mode hides', async () => {
    const { user } = renderAppAt('/welcome', null);
    await user.click(await screen.findByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    const spoilers = screen.getByRole('group', { name: 'Spoilers' });
    expect(spoilers).toHaveAccessibleDescription(/later chapters stay hidden/);
    await user.click(screen.getByLabelText('Show everything'));
    expect(spoilers).toHaveAccessibleDescription(/every chapter/);
  });

  it('speaks the picked language at once and stores nothing before the start', async () => {
    const { storage, user } = renderAppAt('/welcome', null);
    await user.click(await screen.findByLabelText('Русский'));
    expect(screen.getByRole('heading', { level: 1, name: 'Настроим справочник' })).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute('lang', 'ru');
    await user.click(screen.getByRole('button', { name: 'Дальше' }));
    expect(await screen.findByLabelText('Глава 3')).toBeInTheDocument();
    expect(storage.values.has(SETTINGS_KEY)).toBe(false);
    // The questions ask for nothing in the new language, so a failed load cannot take them away.
    expect(server.requests).not.toContain(MAIN_FILE_RU);
  });

  it('offers every chapter of the guide, before the story and after it', async () => {
    const { user } = renderAppAt('/welcome', null);
    await user.click(await screen.findByRole('button', { name: 'Next' }));
    await screen.findByLabelText('Chapter 1');
    const chapter = screen.getByRole('group', { name: 'Where are you in the story?' });
    expect(
      within(chapter)
        .getAllByRole('radio')
        .map((radio) => radio.parentElement?.textContent),
    ).toEqual(['Not started yet', 'Chapter 1', 'Chapter 2', 'Chapter 3', 'Chapter 4', 'Story finished']);
  });

  it('stays on the last question with a retry when the answers could not be saved', async () => {
    const storage = createMemoryStorage({});
    const write = storage.setItem;
    let failWrite = true;
    storage.setItem = (key, value) => (failWrite ? Promise.reject(new Error('offline')) : write(key, value));
    const { router, user } = renderAppAt('/welcome', null, storage);
    await user.click(await screen.findByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'Start' }));
    expect(await screen.findByText('Settings were not saved.')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/welcome');

    failWrite = false;
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });

  it('marks each language name with its own language, so a screen reader reads "Русский" in Russian', async () => {
    renderAppAt('/welcome', null);
    const language = await screen.findByRole('group', { name: 'Language' });
    expect(within(language).getByText('Русский').closest('[lang]')).toHaveAttribute('lang', 'ru');
    expect(within(language).getByText('English').closest('[lang]')).toHaveAttribute('lang', 'en');
  });

  it('sends a player who already answered home instead of offering to answer again', async () => {
    const { router } = renderAppAt('/welcome', { language: 'ru', chapter: 2, spoilerMode: 'my-chapter' });
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(screen.queryByRole('button', { name: 'Дальше' })).not.toBeInTheDocument();
  });

  it('offers a retry, not the questions, when the stored answers cannot be read, so a save cannot erase them', async () => {
    let failRead = true;
    const storage = createMemoryStorage({ [SETTINGS_KEY]: JSON.stringify(CHAPTER_TWO) });
    const read = storage.getItem;
    storage.getItem = (key) => (failRead ? Promise.reject(new Error('timeout')) : read(key));
    const { router, user } = renderAppAt('/welcome', CHAPTER_TWO, storage);
    expect(await screen.findByRole('alert')).toHaveTextContent('Your settings could not be read.');
    expect(screen.queryByRole('button', { name: 'Next' })).not.toBeInTheDocument();

    failRead = false;
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(storage.values.get(SETTINGS_KEY)).toBe(JSON.stringify(CHAPTER_TWO));
  });
});
