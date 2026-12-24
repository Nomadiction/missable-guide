import { expect, it } from 'vitest';

import { resolveStartLink } from '../routing/resolveStartLink';
import { buildShareLink } from './buildShareLink';

it('offers a link that opens the same screen in the friend’s guide', () => {
  const link = buildShareLink('point', 'pier-card', 'Карта у пирса & док');
  const shared = new URL(link);
  expect(shared.origin + shared.pathname).toBe('https://t.me/share/url');
  expect(shared.searchParams.get('text')).toBe('Карта у пирса & док');
  expect(link).not.toContain('+');
  const app = new URL(shared.searchParams.get('url') ?? '');
  expect(app.origin + app.pathname).toBe('https://t.me/MissableGuideBot');
  expect(resolveStartLink(app.searchParams.get('startapp') ?? '')).toBe('/map?point=pier-card');
});
