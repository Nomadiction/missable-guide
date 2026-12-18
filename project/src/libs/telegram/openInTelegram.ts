import { openTelegramLink } from '@tma.js/sdk-react';

// Inside Telegram a t.me link must go through the client, or it opens a web page instead of the chat.
// Returns false outside Telegram, where the plain link does the job.
export function openInTelegram(url: string): boolean {
  if (!openTelegramLink.isAvailable()) {
    return false;
  }
  openTelegramLink(url);
  return true;
}
