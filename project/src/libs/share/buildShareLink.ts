import { buildStartParam } from '../routing/buildStartParam';
import type { START_LINKS } from '../routing/constants/startLinks';
import { BOT_NAME } from '../telegram/constants/botName';

// Telegram's address that offers a link to send. The link opens this very screen in the friend's own guide.
export function buildShareLink(kind: keyof typeof START_LINKS, id: string, text: string): string {
  const appLink = new URL(`https://t.me/${BOT_NAME}`);
  appLink.searchParams.set('startapp', buildStartParam(kind, id));
  const shareLink = new URL('https://t.me/share/url');
  shareLink.searchParams.set('url', appLink.toString());
  shareLink.searchParams.set('text', text);
  // Telegram shows a plus from the query as it is, so spaces travel encoded.
  return shareLink.toString().replaceAll('+', '%20');
}
