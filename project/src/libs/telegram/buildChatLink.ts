import { FEEDBACK_ACCOUNT } from './constants/feedbackAccount';

// A link to the guide's Telegram account. With a draft the chat opens with the message already typed.
export function buildChatLink(draft?: string): string {
  const link = new URL(`https://t.me/${FEEDBACK_ACCOUNT}`);
  if (draft) {
    link.searchParams.set('text', draft);
  }
  return link.toString();
}
