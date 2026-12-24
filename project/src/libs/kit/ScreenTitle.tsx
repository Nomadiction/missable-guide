import { type RefObject, useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

export interface ScreenTitleProps {
  text: string;
  // Given by a screen that sends focus back to its title itself, for example after removing the focused row.
  ref?: RefObject<HTMLHeadingElement | null>;
}

// Focus moves to the new heading when a screen opens, so a screen reader starts reading where the screen did. A new
// title or new query parameters on the same screen (a language change, a search being typed) leave focus alone. The
// page keeps its scroll, or the way back would end at the top instead of the place the player left.
export function ScreenTitle({ text, ref }: ScreenTitleProps) {
  const ownRef = useRef<HTMLHeadingElement>(null);
  const titleRef = ref ?? ownRef;
  const { pathname } = useLocation();
  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
  }, [pathname, titleRef]);
  return (
    <h1 className="kit-screen-title" ref={titleRef} tabIndex={-1}>
      {text}
    </h1>
  );
}
