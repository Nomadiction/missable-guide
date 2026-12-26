import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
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
import { buildGuide, MAIN_FILE_EN } from '../test/fixtures/bundleFixture';
import { CHAPTER_TWO } from '../test/fixtures/settingsFixture';
import { createMemoryStorage } from '../test/memoryStorage';
import { renderAppAt } from '../test/renderAppAt';

// Every save waits until the test lets it through, as with a slow CloudStorage.
function holdWrites(storage: ReturnType<typeof createMemoryStorage>) {
  const write = storage.setItem;
  const waiting: (() => void)[] = [];
  storage.setItem = async (key, value) => {
    await new Promise<void>((resolve) => waiting.push(resolve));
    await write(key, value);
  };
  const answerAll = () =>
    act(async () => {
      // A save let through starts the next one, a few promises later.
      for (let quietTurns = 0; quietTurns < 5; quietTurns += 1) {
        if (waiting.length > 0) {
          quietTurns = 0;
          waiting.splice(0).forEach((resolve) => resolve());
        }
        await new Promise((resolve) => setTimeout(resolve));
      }
    });
  return { answerAll };
}

describe('settings', () => {
  beforeEach(() => {
    installFakeBundleServer().guides = [buildGuide()];
  });

  it('shows the saved answers and saves a pick at once', async () => {
    const { storage, user } = renderAppAt('/settings');
    expect(await screen.findByLabelText('Глава 2')).toBeChecked();
    await user.click(screen.getByLabelText('English'));
    await waitFor(() => expect(JSON.parse(storage.values.get(SETTINGS_KEY) ?? '').language).toBe('en'));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Settings');
    // The title changed with the language, but the screen did not, so focus stays on the answer just picked.
    expect(screen.getByLabelText('English')).toHaveFocus();
  });

  it('brings the sections under the answers together with them, so nothing on the screen moves', async () => {
    const server = installFakeBundleServer();
    let release = () => {};
    server.gate = new Promise((resolve) => (release = resolve));
    renderAppAt('/settings');
    expect(await screen.findByRole('status', { name: 'Загружаем справочник' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument();
    release();
    expect(await screen.findByLabelText('Глава 2')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'О справочнике' })).toBeInTheDocument();
  });

  it('says once that the guide did not load and keeps the sections that work without it', async () => {
    installFakeBundleServer().failing.add('manifest.json');
    renderAppAt('/settings');
    expect(await screen.findAllByRole('alert')).toHaveLength(1);
    expect(screen.getByRole('link', { name: /Источники/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Сбросить прогресс' })).toBeInTheDocument();
  });

  it('keeps the answers and offers a retry when saving fails', async () => {
    const { storage, user } = renderAppAt('/settings');
    const write = storage.setItem;
    storage.setItem = () => Promise.reject(new Error('offline'));
    await user.click(await screen.findByLabelText('Сюжет пройден'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Не удалось сохранить настройки.');
    expect(screen.getByLabelText('Сюжет пройден')).toBeChecked();
    let answer = () => {};
    storage.setItem = async (key, value) => {
      await new Promise<void>((resolve) => (answer = resolve));
      await write(key, value);
    };
    await user.click(screen.getByRole('button', { name: 'Повторить' }));
    answer();
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
    expect(JSON.parse(storage.values.get(SETTINGS_KEY) ?? '').chapter).toBe('done');
  });

  it('saves the text size and sets the whole app in it', async () => {
    const { storage, user } = renderAppAt('/settings');
    const sizes = within(await screen.findByRole('group', { name: 'Размер текста' }));
    expect(sizes.getByLabelText('Обычный')).toBeChecked();
    expect(document.documentElement).toHaveAttribute('data-text-size', 'normal');
    await user.click(sizes.getByLabelText('Крупный'));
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
    const copied = await screen.findByText('Код скопирован, отметок в нём: 17.');
    // Right under its button: below the field it could be off the screen.
    expect(copied.previousElementSibling).toHaveTextContent('Скопировать код');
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

  it('sends the last of quick picks after a slow save, so the older one never lands over it', async () => {
    const { storage, user } = renderAppAt('/settings');
    const write = storage.setItem;
    const sent: string[] = [];
    let answer = () => {};
    storage.setItem = async (key, value) => {
      sent.push(JSON.parse(value).chapter);
      await new Promise<void>((resolve) => (answer = resolve));
      await write(key, value);
    };
    await user.click(await screen.findByLabelText('Глава 1'));
    await user.click(screen.getByLabelText('Глава 3'));
    await user.click(screen.getByLabelText('Сюжет пройден'));
    expect(sent).toEqual([1]);
    answer();
    await waitFor(() => expect(sent).toEqual([1, 'done']));
    answer();
    await waitFor(() => expect(JSON.parse(storage.values.get(SETTINGS_KEY) ?? '').chapter).toBe('done'));
  });

  it('keeps a pick whose save is slow when the player leaves, comes back and picks something else', async () => {
    const { storage, user, router } = renderAppAt('/settings');
    const { answerAll } = holdWrites(storage);
    await user.click(await screen.findByLabelText('Глава 3'));
    await act(() => router.navigate('/reference'));
    await act(() => router.navigate('/settings'));
    expect(await screen.findByLabelText('Глава 3')).toBeChecked();
    await user.click(screen.getByLabelText('Крупный'));
    await answerAll();
    expect(JSON.parse(storage.values.get(SETTINGS_KEY) ?? '')).toMatchObject({ chapter: 3, textSize: 'large' });
  });

  it('says that a pick was not saved after the player has left the settings', async () => {
    const { storage, user, router } = renderAppAt('/settings');
    let fail = () => {};
    storage.setItem = () => new Promise((_resolve, reject) => (fail = () => reject(new Error('timeout'))));
    await user.click(await screen.findByLabelText('Глава 3'));
    await act(() => router.navigate('/reference'));
    fail();
    expect(await screen.findByRole('alert')).toHaveTextContent('Не удалось сохранить настройки.');
  });

  it('deletes everything on a reset, whatever pick is still being saved or made meanwhile', async () => {
    const { storage, user, router } = renderAppAt('/settings');
    const { answerAll } = holdWrites(storage);
    await user.click(await screen.findByLabelText('Глава 1'));
    await user.click(screen.getByLabelText('Глава 3'));
    await user.click(screen.getByRole('button', { name: 'Сбросить прогресс' }));
    await user.click(screen.getByRole('button', { name: 'Да, сбросить' }));
    await user.click(screen.getByLabelText('Сюжет пройден'));
    await answerAll();
    await waitFor(() => expect(router.state.location.pathname).toBe('/welcome'));
    await answerAll();
    expect(storage.values.get(SETTINGS_KEY)).toBe('');
    expect(router.state.location.pathname).toBe('/welcome');
  });

  it('keeps the language question when the guide does not load in the language just picked', async () => {
    installFakeBundleServer().failing.add(MAIN_FILE_EN);
    const { storage, user } = renderAppAt('/settings');
    await user.click(await screen.findByLabelText('English'));
    expect(await screen.findByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument();
    expect(await screen.findByRole('alert')).toContainElement(screen.getByRole('button', { name: 'Try again' }));
    await user.click(screen.getByLabelText('Русский'));
    expect(await screen.findByRole('heading', { level: 1, name: 'Настройки' })).toBeInTheDocument();
    expect(JSON.parse(storage.values.get(SETTINGS_KEY) ?? '').language).toBe('ru');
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
