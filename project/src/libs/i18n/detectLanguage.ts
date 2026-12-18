import type { BundleLanguage } from '../bundle/bundleTypes';
import { readTelegramLanguage } from '../telegram/readTelegramLanguage';

// Telegram's language if it is one of ours, the browser's outside Telegram, English for everything else.
export function detectLanguage(): BundleLanguage {
  const code = (readTelegramLanguage() ?? navigator.language).toLowerCase();
  return code.startsWith('ru') ? 'ru' : 'en';
}
