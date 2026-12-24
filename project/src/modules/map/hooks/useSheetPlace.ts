import { type RefObject, useEffect, useState } from 'react';

// Where the sheet of lists stands: at the foot of the map, over most of it, or up to the top edge of the screen.
export type SheetPlace = 'low' | 'raised' | 'full';

// The page itself scrolls the sheet over the map, so its place is read from the scroll.
export function useSheetPlace(sheetRef: RefObject<HTMLElement | null>): SheetPlace {
  const [place, setPlace] = useState<SheetPlace>('low');
  useEffect(() => {
    const readPlace = () => {
      const sheet = sheetRef.current;
      if (sheet) {
        setPlace(classifySheetTop(sheet));
      }
    };
    readPlace();
    window.addEventListener('scroll', readPlace, { passive: true });
    window.addEventListener('resize', readPlace);
    return () => {
      window.removeEventListener('scroll', readPlace);
      window.removeEventListener('resize', readPlace);
    };
  }, [sheetRef]);
  return place;
}

function classifySheetTop(sheet: HTMLElement): SheetPlace {
  const { top } = sheet.getBoundingClientRect();
  // Where the styles of the page and its own stop it, under Telegram's controls. A scroll may end half a pixel short.
  const edge =
    readPixels(getComputedStyle(document.documentElement).scrollPaddingTop) +
    readPixels(getComputedStyle(sheet).scrollMarginTop);
  if (top <= edge + 1) {
    return 'full';
  }
  return top < window.innerHeight / 2 ? 'raised' : 'low';
}

function readPixels(length: string): number {
  return Number.parseFloat(length) || 0;
}
