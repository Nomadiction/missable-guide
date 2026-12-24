import { type RefObject, useEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router';

import { enterScreen } from '../libs/kit/enterScreen';
import { readEntranceSide } from '../libs/routing/readEntranceSide';
import type { AppSection } from '../libs/routing/constants/sections';

// Moves every new address into place. Within one tab it comes from the side it lies on, while another tab lies on no
// side, so it only rises, as the first screen does. A link that knows the side, such as a swipe, says it itself.
export function useScreenEntrance(
  screen: RefObject<HTMLElement | null>,
  pathname: string,
  section: AppSection | null,
): void {
  const isBack = useNavigationType() === 'POP';
  const saidSide = readEntranceSide(useLocation().state);
  const last = useRef<{ pathname: string; section: AppSection | null } | null>(null);
  useEffect(() => {
    const previous = last.current;
    // A filter in the address of the same screen is no new screen.
    if (previous?.pathname === pathname) {
      return;
    }
    last.current = { pathname, section };
    const isSameTab = previous !== null && previous.section === section;
    const usualSide = isSameTab ? (isBack ? 'left' : 'right') : 'below';
    enterScreen(screen.current, isBack ? usualSide : (saidSide ?? usualSide));
  }, [screen, pathname, section, isBack, saidSide]);
}
