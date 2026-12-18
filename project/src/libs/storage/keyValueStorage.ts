// Asynchronous storage the settings are kept in: Telegram CloudStorage inside Telegram, localStorage outside it.
export interface KeyValueStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}
