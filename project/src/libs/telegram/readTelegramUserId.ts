import { retrieveLaunchParams } from '@tma.js/sdk-react';

// The id of the Telegram user who opened the app, or null when the launch carries none.
export function readTelegramUserId(): string | null {
  try {
    const id = retrieveLaunchParams().tgWebAppData?.user?.id;
    return id === undefined ? null : String(id);
  } catch {
    return null;
  }
}
