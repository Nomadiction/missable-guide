import { isTMA, retrieveLaunchParams } from '@tma.js/sdk-react';

// isTMA() is true inside any Telegram webview, even when the launch parameters do not parse, and a throw here would
// break every screen that names a string, the crash screen included. Unknown means the browser decides.
export function readTelegramLanguage(): string | null {
  try {
    return isTMA() ? (retrieveLaunchParams().tgWebAppData?.user?.language_code ?? null) : null;
  } catch {
    return null;
  }
}
