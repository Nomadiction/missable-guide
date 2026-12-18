import { openLink } from '@tma.js/sdk-react';

// Inside Telegram a page of another site goes through the client, which opens it without closing the guide.
// Returns false outside Telegram, where the plain link does the job.
export function openOutside(url: string): boolean {
  if (!openLink.isAvailable()) {
    return false;
  }
  openLink(url);
  return true;
}
