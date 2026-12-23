// Storage of the player's settings, marks and bookmarks: CloudStorage inside Telegram, localStorage outside it.
export interface KeyValueStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}
