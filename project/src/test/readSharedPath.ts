import { screen } from '@testing-library/react';

import { resolveStartLink } from '../libs/routing/resolveStartLink';

// Where the "share" link of the screen takes a friend: the start parameter inside it, read as the app reads it.
export function readSharedPath(): string | null {
  const link = screen.getByRole<HTMLAnchorElement>('link', { name: /^Поделиться/ });
  const appLink = new URL(link.href).searchParams.get('url') ?? '';
  return resolveStartLink(new URL(appLink).searchParams.get('startapp') ?? '');
}
