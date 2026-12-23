import { type RefObject, useEffect, useRef } from 'react';
import { useNavigationType } from 'react-router';

import { enterScreen } from '../libs/kit/enterScreen';
import type { AppSection } from '../libs/routing/constants/sections';

// Moves every new address into place. Within one tab it comes from the side it lies on, while another tab lies on no
// side, so it only rises, as the first screen does.
export function useScreenEntrance(
  screen: RefObject<HTMLElement | null>,
  pathname: string,
  section: AppSection | null,
): void {
  const isBack = useNavigationType() === 'POP';
  const last = useRef<{ pathname: string; section: AppSection | null } | null>(null);
  useEffect(() => {
    const previous = last.current;
    // A filter in the address of the same screen is no new screen.
    if (previous?.pathname === pathname) {
      return;
    }
    last.current = { pathname, section };
    const isSameTab = previous !== null && previous.section === section;
    enterScreen(screen.current, isSameTab ? (isBack ? 'left' : 'right') : 'below');
  }, [screen, pathname, section, isBack]);
}
