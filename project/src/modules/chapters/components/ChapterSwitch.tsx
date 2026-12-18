import { useStrings } from '../../../libs/i18n/useStrings';
import { PagerLinks } from '../../../libs/kit/PagerLinks';
import { buildPath } from '../../../libs/routing/buildPath';

export interface ChapterSwitchProps {
  current: number;
  numbers: number[];
}

// The neighbouring chapters, so a player can look back or ahead without the settings. A closed chapter shows its
// stub, so the switch itself spoils nothing.
export function ChapterSwitch({ current, numbers }: ChapterSwitchProps) {
  const strings = useStrings();
  const previous = numbers.filter((number) => number < current).at(-1);
  const next = numbers.find((number) => number > current);
  const link = (number: number | undefined) =>
    number === undefined
      ? undefined
      : { to: buildPath('chapter', { chapterNumber: String(number) }), text: strings.chapter(number) };
  return <PagerLinks label={strings.chapterSwitch} previous={link(previous)} next={link(next)} />;
}
