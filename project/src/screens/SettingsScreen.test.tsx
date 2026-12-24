import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { installFakeBundleServer } from '../test/fakeBundleServer';
import {
  FACTS_KEY,
  LOCATIONS_KEY,
  MISSIONS_KEY,
  PROGRESS_KEY,
  STEPS_KEY,
} from '../libs/progress/constants/progressKey';
import { encodeMarks } from '../libs/progress/transfer/marksCode';
import { SETTINGS_KEY } from '../libs/settings/constants/settingsKey';
import { buildGuide } from '../test/fixtures/bundleFixture';
import { CHAPTER_TWO } from '../test/fixtures/settingsFixture';
import { createMemoryStorage } from '../test/memoryStorage';
import { renderAppAt } from '../test/renderAppAt';

describe('settings', () => {
  beforeEach(() => {
    installFakeBundleServer().guides = [buildGuide()];
  });

  it('shows the saved answers and saves a change', async () => {
    const { storage, user } = renderAppAt('/settings');
    expect(await screen.findByLabelText('Глава 2')).toBeChecked();
    await user.click(screen.getByLabelText('English'));
    await user.click(screen.getByRole('button', { name: 'Сохранить' }));
    expect(await screen.findByText('Settings saved.')).toHaveAttribute('role', 'status');
    expect(JSON.parse(storage.values.get(SETTINGS_KEY) ?? '').language).toBe('en');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Settings');
    // The title changed with the language, but the screen did not, so focus stays on the button just pressed.
    expect(screen.getByRole('button', { name: 'Saved' })).toHaveFocus();
  });

  it('keeps the answers and offers a retry when saving fails', async () => {
    const { storage, user } = renderAppAt('/settings');
    storage.setItem = () => Promise.reject(new Error('offline'));
    await user.click(await screen.findByLabelText('Сюжет пройден'));
    await user.click(screen.getByRole('button', { name: 'Сохранить' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Не удалось сохранить настройки.');
    expect(screen.getByLabelText('Сюжет пройден')).toBeChecked();
    expect(screen.getByRole('button', { name: 'Повторить' })).toBeEnabled();
  });

  it('saves the text size and sets the whole app in it', async () => {
    const { storage, user } = renderAppAt('/settings');
    const sizes = within(await screen.findByRole('group', { name: 'Размер текста' }));
    expect(sizes.getByLabelText('Обычный')).toBeChecked();
    expect(document.documentElement).toHaveAttribute('data-text-size', 'normal');
    await user.click(sizes.getByLabelText('Крупный'));
    await user.click(screen.getByRole('button', { name: 'Сохранить' }));
    await waitFor(() => expect(document.documentElement).toHaveAttribute('data-text-size', 'large'));
    expect(JSON.parse(storage.values.get(SETTINGS_KEY) ?? '').textSize).toBe('large');
  });

  it('carries the marks to another account by a code and keeps the ones already there', async () => {
    const old = createMemoryStorage({
      [SETTINGS_KEY]: JSON.stringify(CHAPTER_TWO),
      [MISSIONS_KEY]: '["opening","side-job"]',
      [PROGRESS_KEY]: '{"flamingos":12}',
      [FACTS_KEY]: '["safe-buy"]',
      [LOCATIONS_KEY]: '["pier-card"]',
      [STEPS_KEY]: '{"grab-shotgun":2}',
    });
    const first = renderAppAt('/settings', CHAPTER_TWO, old);
    await first.user.click(await screen.findByRole('button', { name: 'Перенести отметки на другой аккаунт' }));
    await first.user.click(screen.getByRole('button', { name: 'Скопировать код' }));
    expect(await screen.findByText('Код скопирован, отметок в нём: 17.')).toBeInTheDocument();
    const code = await navigator.clipboard.readText();
    cleanup();

    const own = createMemoryStorage({
      [SETTINGS_KEY]: JSON.stringify(CHAPTER_TWO),
      [MISSIONS_KEY]: '["call-back"]',
      [PROGRESS_KEY]: '{"flamingos":9,"cards-red":3}',
      [STEPS_KEY]: '{"grab-shotgun":5}',
    });
    const second = renderAppAt('/settings', CHAPTER_TWO, own);
    await second.user.click(await screen.findByRole('button', { name: 'Перенести отметки на другой аккаунт' }));
    const field = screen.getByLabelText('Код с другого аккаунта');
    const add = screen.getByRole('button', { name: 'Добавить отметки' });
    expect(add).toBeDisabled();
    fireEvent.change(field, { target: { value: 'не код' } });
    await second.user.click(add);
    expect(await screen.findByText(/Это не код с отметками/)).toHaveAttribute('role', 'status');
    // The wrong text stays, so the player sees what was pasted.
    expect(field).toHaveValue('не код');
    fireEvent.change(field, { target: { value: code } });
    await second.user.click(add);
    expect(await screen.findByText(/Готово, отметок в коде: 17/)).toBeInTheDocument();
    await waitFor(() =>
      expect(JSON.parse(own.values.get(MISSIONS_KEY) ?? '')).toEqual(['call-back', 'opening', 'side-job']),
    );
    await waitFor(() => expect(own.values.get(PROGRESS_KEY)).toBe('{"flamingos":12,"cards-red":3}'));
    // The two halves of the guide make it whole, so its fact is marked and no steps are kept.
    expect(own.values.get(FACTS_KEY)).toBe('["safe-buy","ch2-gone"]');
    expect(own.values.get(LOCATIONS_KEY)).toBe('["pier-card"]');
    expect(own.values.get(STEPS_KEY)).toBe('{}');
  });

  it('keeps the code in the field when the marks do not reach the storage', async () => {
    const code = await encodeMarks({ counts: {}, missions: ['side-job'], facts: [], locations: [], steps: {} });
    const { storage, user } = renderAppAt('/settings');
    await user.click(await screen.findByRole('button', { name: 'Перенести отметки на другой аккаунт' }));
    const field = screen.getByLabelText('Код с другого аккаунта');
    fireEvent.change(field, { target: { value: code } });
    const write = storage.setItem;
    storage.setItem = () => Promise.reject(new Error('offline'));
    await user.click(screen.getByRole('button', { name: 'Добавить отметки' }));
    expect(await screen.findByText(/Сохранились не все отметки/)).toBeInTheDocument();
    expect(field).toHaveValue(code);
    storage.setItem = write;
    await user.click(screen.getByRole('button', { name: 'Добавить отметки' }));
    expect(await screen.findByText(/Готово, отметок в коде: 1/)).toBeInTheDocument();
    expect(storage.values.get(MISSIONS_KEY)).toBe('["side-job"]');
  });

  it('shows the code to copy by hand where the client keeps the clipboard to itself', async () => {
    const { user } = renderAppAt('/settings');
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
    await user.click(await screen.findByRole('button', { name: 'Перенести отметки на другой аккаунт' }));
    await user.click(screen.getByRole('button', { name: 'Скопировать код' }));
    expect(((await screen.findByLabelText('Ваш код')) as HTMLTextAreaElement).value).toMatch(/^GP[01]\./);
  });

  it('cannot be saved twice while a save is under way', async () => {
    const { storage, user } = renderAppAt('/settings');
    storage.setItem = () => new Promise(() => {});
    await user.click(await screen.findByLabelText('Сюжет пройден'));
    await user.click(screen.getByRole('button', { name: 'Сохранить' }));
    expect(screen.getByRole('button', { name: 'Сохраняем' })).toBeDisabled();
  });

  it('does not take a returning player for a new one when the settings cannot be read', async () => {
    let failRead = true;
    const storage = createMemoryStorage({ [SETTINGS_KEY]: JSON.stringify(CHAPTER_TWO) });
    const read = storage.getItem;
    storage.getItem = (key) => (failRead ? Promise.reject(new Error('timeout')) : read(key));
    const { router, user } = renderAppAt('/reference', CHAPTER_TWO, storage);
    // The chosen language is unknown until the read succeeds, so the message comes in the browser's language.
    expect(await screen.findByRole('alert')).toHaveTextContent('Your settings could not be read.');
    expect(router.state.location.pathname).toBe('/reference');

    failRead = false;
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('link', { name: /Деньги/ })).toBeInTheDocument();
  });
});
