import type { ReactNode } from 'react';

import { openInTelegram } from './openInTelegram';

export interface TelegramLinkProps {
  href: string;
  children: ReactNode;
  // The id of the text the link is about, for a list where every link has the same words.
  describedBy?: string | undefined;
}

// A t.me link that opens the chat inside Telegram and works as a plain link outside it.
export function TelegramLink({ href, children, describedBy }: TelegramLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-describedby={describedBy}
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
