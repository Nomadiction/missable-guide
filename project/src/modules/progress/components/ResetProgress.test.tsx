import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { FACTS_KEY, LOCATIONS_KEY, MISSIONS_KEY, PROGRESS_KEY } from '../../../libs/progress/constants/progressKey';
import { SETTINGS_KEY } from '../../../libs/settings/constants/settingsKey';
import { installFakeBundleServer } from '../../../test/fakeBundleServer';
import { CHAPTER_TWO } from '../../../test/fixtures/settingsFixture';
import { createMemoryStorage } from '../../../test/memoryStorage';
import { renderAppAt } from '../../../test/renderAppAt';

const createStorageWithMarks = () =>
  createMemoryStorage({
    [SETTINGS_KEY]: JSON.stringify(CHAPTER_TWO),
    [PROGRESS_KEY]: JSON.stringify({ flamingos: 7 }),
    [MISSIONS_KEY]: JSON.stringify(['side-job']),
    [FACTS_KEY]: JSON.stringify(['ch2-gone']),
    [LOCATIONS_KEY]: JSON.stringify(['pier-card']),
  });

describe('ResetProgress', () => {
  beforeEach(() => {
    installFakeBundleServer();
  });

  it('deletes the marks and the answers only after a second yes, then asks the first questions', async () => {
    const storage = createStorageWithMarks();
    const { user, router } = renderAppAt('/settings', CHAPTER_TWO, storage);
    await user.click(await screen.findByRole('button', { name: 'Сбросить прогресс' }));
    expect(storage.values.get(PROGRESS_KEY)).toBe('{"flamingos":7}');
    await user.click(screen.getByRole('button', { name: 'Да, сбросить' }));
    await waitFor(() => expect(storage.values.get(SETTINGS_KEY)).toBe(''));
    await waitFor(() => expect(router.state.location.pathname).toBe('/welcome'));
    expect(storage.values.get(PROGRESS_KEY)).toBe('{}');
    expect(storage.values.get(MISSIONS_KEY)).toBe('[]');
    expect(storage.values.get(FACTS_KEY)).toBe('[]');
    expect(storage.values.get(LOCATIONS_KEY)).toBe('[]');
    expect(storage.values.get(SETTINGS_KEY)).toBe('');
    // The questions lead home as on the very first launch, not back to the settings.
    await user.click(await screen.findByRole('button', { name: 'Next' }));
    await user.click(await screen.findByRole('button', { name: 'Next' }));
    await user.click(await screen.findByRole('button', { name: 'Start' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });

  it('keeps the marks on cancel', async () => {
    const storage = createStorageWithMarks();
    const { user } = renderAppAt('/settings', CHAPTER_TWO, storage);
    await user.click(await screen.findByRole('button', { name: 'Сбросить прогресс' }));
    expect(screen.getByRole('button', { name: 'Да, сбросить' })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Да, сбросить' })).toHaveAccessibleDescription(/Вернуть их будет нельзя/);
    await user.click(screen.getByRole('button', { name: 'Отмена' }));
    expect(screen.getByRole('button', { name: 'Сбросить прогресс' })).toHaveFocus();
    expect(storage.values.get(PROGRESS_KEY)).toBe('{"flamingos":7}');
  });

  it('keeps both buttons off while the deletion runs', async () => {
    const stored = createStorageWithMarks();
    const storage = { ...stored, setItem: () => new Promise<void>(() => undefined) };
    const { user } = renderAppAt('/settings', CHAPTER_TWO, storage);
    await user.click(await screen.findByRole('button', { name: 'Сбросить прогресс' }));
    await user.click(screen.getByRole('button', { name: 'Да, сбросить' }));
    expect(screen.getByRole('button', { name: 'Да, сбросить' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Отмена' })).toBeDisabled();
  });

  it('says so when the storage refuses', async () => {
    const stored = createStorageWithMarks();
    const storage = {
      ...stored,
      setItem: (key: string, value: string) =>
        key === PROGRESS_KEY ? Promise.reject(new Error('offline')) : stored.setItem(key, value),
    };
    const { user } = renderAppAt('/settings', CHAPTER_TWO, storage);
    await user.click(await screen.findByRole('button', { name: 'Сбросить прогресс' }));
    await user.click(screen.getByRole('button', { name: 'Да, сбросить' }));
    await waitFor(() =>
      expect(screen.getByText('Не удалось сбросить прогресс, попробуйте ещё раз.')).toBeInTheDocument(),
    );
    expect(screen.getByRole('button', { name: 'Сбросить прогресс' })).toHaveFocus();
    expect(stored.values.get(PROGRESS_KEY)).toBe('{"flamingos":7}');
    // The missions went through, and a retry finishes the reset without bringing them back.
    expect(stored.values.get(MISSIONS_KEY)).toBe('[]');
    expect(stored.values.get(SETTINGS_KEY)).toBe(JSON.stringify(CHAPTER_TWO));
  });

  it('stays on the screen with the answers in use when they could not be deleted', async () => {
    const stored = createStorageWithMarks();
    let writeFails = true;
    const storage = {
      ...stored,
      setItem: (key: string, value: string) =>
        key === SETTINGS_KEY && writeFails ? Promise.reject(new Error('offline')) : stored.setItem(key, value),
    };
    const { user, router } = renderAppAt('/settings', CHAPTER_TWO, storage);
    await user.click(await screen.findByRole('button', { name: 'Сбросить прогресс' }));
    await user.click(screen.getByRole('button', { name: 'Да, сбросить' }));
    expect(await screen.findByText('Не удалось сбросить прогресс, попробуйте ещё раз.')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/settings');
    // The answers work as before, and the next pick is stored with the rest of them.
    writeFails = false;
    await user.click(screen.getByLabelText('Глава 3'));
    await waitFor(() =>
      expect(JSON.parse(stored.values.get(SETTINGS_KEY) ?? '')).toEqual({ ...CHAPTER_TWO, chapter: 3 }),
    );
  });
});
