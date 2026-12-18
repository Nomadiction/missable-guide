import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { installFakeBundleServer } from '../test/fakeBundleServer';
import { SETTINGS_KEY } from '../libs/settings/constants/settingsKey';
import { CHAPTER_TWO } from '../test/fixtures/settingsFixture';
import { createMemoryStorage } from '../test/memoryStorage';
import { renderAppAt } from '../test/renderAppAt';

describe('settings', () => {
  beforeEach(() => {
    installFakeBundleServer();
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
    expect(screen.getByRole('button', { name: 'Save' })).toHaveFocus();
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
