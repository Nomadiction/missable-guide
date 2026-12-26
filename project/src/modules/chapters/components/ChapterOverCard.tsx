import { useStrings } from '../../../libs/i18n/useStrings';
import { Card } from '../../../libs/kit/Card';
import { Celebration } from '../../../libs/kit/Celebration';
import { Section } from '../../../libs/kit/Section';
import { STORY_DONE } from '../../../libs/settings/constants/storyDone';
import { MoveToChapterButton } from './MoveToChapterButton';

export interface ChapterOverCardProps {
  // None when the story ends with this chapter.
  nextNumber: number | null;
}

// Offers the next chapter once this one is behind the player.
export function ChapterOverCard({ nextNumber }: ChapterOverCardProps) {
  const strings = useStrings();
  return (
    <Section title={strings.chapterOverTitle}>
      <Card>
        <p>{nextNumber === null ? strings.storyOverText : strings.chapterOverText(nextNumber)}</p>
        <div className="kit-celebration-place">
          <Celebration />
          <MoveToChapterButton chapter={nextNumber ?? STORY_DONE}>
            {nextNumber === null ? strings.moveToStoryDone : strings.moveToChapter(nextNumber)}
          </MoveToChapterButton>
        </div>
      </Card>
    </Section>
  );
}
