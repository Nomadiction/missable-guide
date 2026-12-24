import { useId } from 'react';

import type { Guide } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { Button } from '../../../libs/kit/Button';
import { Celebration } from '../../../libs/kit/Celebration';
import { MoreLink } from '../../../libs/kit/MoreLink';
import { ProgressBar } from '../../../libs/kit/ProgressBar';
import { useJustDone } from '../../../libs/kit/useJustDone';
import { buildPath } from '../../../libs/routing/buildPath';
import type { GuideMarks } from '../hooks/useGuideMarks';
import { GuideBlockHead } from './GuideBlockHead';
import { GuideSteps } from './GuideSteps';

export interface GuideProgressProps {
  guide: Guide;
  marks: GuideMarks | null;
}

// The steps to tick, how many are done, and the mark of the guide as a whole. A finished guide leads on.
export function GuideProgress({ guide, marks }: GuideProgressProps) {
  const strings = useStrings();
  const titleId = useId();
  const isJustDone = useJustDone(marks && marks.done);
  return (
    <section className="guide-progress" aria-labelledby={titleId}>
      <GuideBlockHead
        icon="steps"
        title={strings.guideStepsTitle}
        titleId={titleId}
        note={marks ? strings.guideStepsDone(marks.doneSteps.size, guide.steps.length) : undefined}
      />
      {marks && <ProgressBar share={marks.doneSteps.size / guide.steps.length} />}
      <GuideSteps label={strings.guideStepsTitle} steps={guide.steps} marks={marks} />
      {marks && (
        <div className="kit-celebration-place">
          {isJustDone && <Celebration />}
          <Button variant={marks.done ? 'secondary' : 'primary'} wide onClick={() => marks.markGuide(!marks.done)}>
            {marks.done ? strings.guideUndo : strings.guideMarkDone}
          </Button>
        </div>
      )}
      {marks?.done && <MoreLink to={buildPath('home')}>{strings.guideWhatNext}</MoreLink>}
    </section>
  );
}
