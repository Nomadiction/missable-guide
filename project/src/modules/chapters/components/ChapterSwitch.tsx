import { useStrings } from '../../../libs/i18n/useStrings';
import { SegmentLinks } from '../../../libs/kit/SegmentLinks';
import { buildPath } from '../../../libs/routing/buildPath';

export interface ChapterSwitchProps {
  current: number;
  numbers: number[];
}

// Every chapter by its number, so a player can look back or ahead without the settings. A closed chapter shows its
// stub, so the switch itself spoils nothing.
export function ChapterSwitch({ current, numbers }: ChapterSwitchProps) {
  const strings = useStrings();
  return (
    <SegmentLinks
      label={strings.chapterSwitch}
      currentIndex={numbers.indexOf(current)}
      links={numbers.map((number) => ({
        to: buildPath('chapter', { chapterNumber: String(number) }),
        text: String(number),
        name: strings.chapter(number),
      }))}
    />
  );
}
