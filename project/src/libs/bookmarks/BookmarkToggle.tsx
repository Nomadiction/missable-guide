import { useStrings } from '../i18n/useStrings';
import { Button } from '../kit/Button';
import { LiveRegion } from '../kit/LiveRegion';
import type { BookmarkKind } from './bookmarkTypes';
import { useBookmarkToggle } from './useBookmarkToggle';

export interface BookmarkToggleProps {
  kind: BookmarkKind;
  id: string;
}

// The worded toggle of a record screen, where one bookmark stands alone. A fact card draws an icon instead (FactCard).
export function BookmarkToggle({ kind, id }: BookmarkToggleProps) {
  const strings = useStrings();
  const toggle = useBookmarkToggle(kind, id);
  if (!toggle) {
    return null;
  }
  return (
    <>
      <Button variant="secondary" pressed={toggle.pressed} onClick={toggle.toggle}>
        {/* A mission screen also carries the cards of its facts, so its own button needs a name of its own. */}
        {kind === 'missions' ? strings.bookmarkMissionToggle : strings.bookmarkToggle}
      </Button>
      <LiveRegion>{toggle.isFull ? strings.bookmarksFull : ''}</LiveRegion>
    </>
  );
}
