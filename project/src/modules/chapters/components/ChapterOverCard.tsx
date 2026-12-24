import { useState } from 'react';

import { useStrings } from '../../../libs/i18n/useStrings';
import { Button } from '../../../libs/kit/Button';
import { Card } from '../../../libs/kit/Card';
import { Celebration } from '../../../libs/kit/Celebration';
import { LiveRegion } from '../../../libs/kit/LiveRegion';
import { Section } from '../../../libs/kit/Section';
import { STORY_DONE } from '../../../libs/settings/constants/storyDone';
import { useChosenSettings } from '../../../libs/settings/useChosenSettings';
import { useSettings } from '../../../libs/settings/useSettings';

export interface ChapterOverCardProps {
  // None when the story ends with this chapter.
  nextNumber: number | null;
}

// Moves the player on to the next chapter in one tap, since the whole guide opens by the chapter in the settings.
export function ChapterOverCard({ nextNumber }: ChapterOverCardProps) {
  const strings = useStrings();
  const settings = useChosenSettings();
  const { save } = useSettings();
  const [hasFailed, setHasFailed] = useState(false);
  const moveOn = async () => {
    setHasFailed(false);
    try {
      await save({ ...settings, chapter: nextNumber ?? STORY_DONE });
    } catch {
      setHasFailed(true);
    }
  };
  return (
    <Section title={strings.chapterOverTitle}>
      <Card>
        <p>{nextNumber === null ? strings.storyOverText : strings.chapterOverText(nextNumber)}</p>
        <div className="kit-celebration-place">
          <Celebration />
          <Button wide onClick={() => void moveOn()}>
            {nextNumber === null ? strings.moveToStoryDone : strings.moveToChapter(nextNumber)}
          </Button>
        </div>
        <LiveRegion>{hasFailed ? strings.saveFailed : ''}</LiveRegion>
      </Card>
    </Section>
  );
}
