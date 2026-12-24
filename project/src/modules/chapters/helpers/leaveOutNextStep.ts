import type { ChapterView } from './selectChapterView';
import type { NextStep } from './selectNextStep';

// The chapter without what already stands over it as the next thing to do, so one card does not come twice in a row.
export function leaveOutNextStep(view: ChapterView, next: NextStep): ChapterView {
  switch (next.kind) {
    case 'guide':
      return { ...view, guides: view.guides.filter(({ id }) => id !== next.guide.id) };
    case 'mission':
      return { ...view, missable: view.missable.filter(({ id }) => id !== next.mission.id) };
    case 'chapter-over':
      return view;
  }
}
