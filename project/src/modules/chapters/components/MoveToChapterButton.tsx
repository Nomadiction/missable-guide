import { Button } from '../../../libs/kit/Button';
import type { PlayerChapter } from '../../../libs/settings/settingsTypes';
import { useSettings } from '../../../libs/settings/useSettings';

export interface MoveToChapterButtonProps {
  chapter: PlayerChapter;
  children: string;
}

// Moves the player to a chapter in one tap, since the whole guide opens by the chapter in the settings.
export function MoveToChapterButton({ chapter, children }: MoveToChapterButtonProps) {
  const { change } = useSettings();
  return (
    <Button wide onClick={() => change({ chapter })}>
      {children}
    </Button>
  );
}
