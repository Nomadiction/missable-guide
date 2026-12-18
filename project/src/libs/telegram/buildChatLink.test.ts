import { describe, expect, it } from 'vitest';

import { buildChatLink } from './buildChatLink';

describe('buildChatLink', () => {
  it("opens the owner's chat with the draft typed and safely encoded", () => {
    const link = new URL(buildChatLink('Неточность в факте a&b: '));
    expect(link.origin + link.pathname).toBe('https://t.me/stashowner');
    expect(link.searchParams.get('text')).toBe('Неточность в факте a&b: ');
    expect([...link.searchParams.keys()]).toEqual(['text']);
  });

  it('opens the chat with nothing typed when there is no draft', () => {
    expect(buildChatLink()).toBe('https://t.me/stashowner');
    expect(buildChatLink('')).toBe('https://t.me/stashowner');
  });
});
