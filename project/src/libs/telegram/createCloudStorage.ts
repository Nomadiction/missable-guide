import { cloudStorage } from '@tma.js/sdk-react';

import type { KeyValueStorage } from '../storage/keyValueStorage';

// CloudStorage keeps settings with the Telegram account, so they follow the player to another device.
export function createCloudStorage(): KeyValueStorage | null {
  if (!cloudStorage.isSupported()) {
    return null;
  }
  return {
    getItem: async (key) => (await cloudStorage.getItem(key)) || null,
    setItem: (key, value) => cloudStorage.setItem(key, value),
  };
}
