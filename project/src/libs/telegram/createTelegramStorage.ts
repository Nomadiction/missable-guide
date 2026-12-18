import type { KeyValueStorage } from '../storage/keyValueStorage';
import { readLocalStorage } from '../storage/readLocalStorage';
import { withDeviceCopy } from '../storage/withDeviceCopy';
import { createCloudStorage } from './createCloudStorage';
import { readTelegramUserId } from './readTelegramUserId';

// CloudStorage with a copy on the device for opening without a network. Two accounts on one phone share the
// webview's localStorage, so the copy is kept per Telegram user, and without a user id there is no copy.
export function createTelegramStorage(): KeyValueStorage | null {
  const cloud = createCloudStorage();
  const device = readLocalStorage();
  const ownerId = readTelegramUserId();
  if (!cloud || !device || !ownerId) {
    return cloud;
  }
  return withDeviceCopy(cloud, device, ownerId);
}
