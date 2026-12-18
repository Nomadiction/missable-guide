import type { ReactNode } from 'react';

import { openInTelegram } from './openInTelegram';

// A t.me link that opens the chat inside Telegram and works as a plain link outside it.
export function TelegramLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      onClick={(event) => {
        if (openInTelegram(href)) {
          event.preventDefault();
        }
      }}
    >
      {children}
    </a>
  );
}
