import { BEFORE_STORY } from '../../../libs/bundle/constants/chapters';
import { useStrings } from '../../../libs/i18n/useStrings';
import { ChoiceGroup } from '../../../libs/kit/ChoiceGroup';
import { STORY_DONE } from '../../../libs/settings/constants/storyDone';
import type { PlayerChapter } from '../../../libs/settings/settingsTypes';

export interface StoryQuestionProps {
  chapterNumbers: number[];
  value: PlayerChapter;
  onChange: (chapter: PlayerChapter) => void;
  // For a screen whose title already asks the question.
  isLegendHidden?: boolean;
}

export function StoryQuestion({ chapterNumbers, value, onChange, isLegendHidden = false }: StoryQuestionProps) {
  const strings = useStrings();
  return (
    <ChoiceGroup
      legend={strings.chapterQuestion}
      isLegendHidden={isLegendHidden}
      choices={[
        { value: String(BEFORE_STORY), label: strings.notStarted },
        ...chapterNumbers.map((number) => ({ value: String(number), label: strings.chapter(number) })),
        { value: STORY_DONE, label: strings.storyDone },
      ]}
      value={String(value)}
      onChange={(chapter) => onChange(chapter === STORY_DONE ? STORY_DONE : Number(chapter))}
      look="grid"
    />
  );
}
