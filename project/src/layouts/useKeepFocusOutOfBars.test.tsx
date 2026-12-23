import { render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useKeepFocusOutOfBars } from './useKeepFocusOutOfBars';

// jsdom lays nothing out, so each element is told where it stands.
function placeAt(element: Element | null, top: number, bottom: number) {
  vi.spyOn(element ?? document.body, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, top, 100, bottom - top));
}

function Screen() {
  const header = useRef<HTMLElement>(null);
  const tabs = useRef<HTMLElement>(null);
  useKeepFocusOutOfBars(header, tabs);
  return (
    <>
      <header ref={header}>Шапка</header>
      <div className="app-layout-notices">Отметка не сохранилась</div>
      <button type="button">Строка</button>
      <nav ref={tabs}>Вкладки</nav>
    </>
  );
}

describe('useKeepFocusOutOfBars', () => {
  afterEach(() => vi.restoreAllMocks());

  it('scrolls a focused control out from under the notice that sticks below the header', () => {
    const scrollBy = vi.spyOn(window, 'scrollBy').mockImplementation(() => undefined);
    render(<Screen />);
    placeAt(screen.getByRole('banner'), 0, 60);
    placeAt(screen.getByText('Отметка не сохранилась'), 60, 150);
    placeAt(screen.getByRole('navigation'), 700, 760);
    placeAt(screen.getByRole('button'), 100, 140);
    screen.getByRole('button').focus();
    expect(scrollBy).toHaveBeenCalledWith(0, -50);
  });
});
