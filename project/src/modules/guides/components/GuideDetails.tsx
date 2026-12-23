import type { Guide, Mission } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { Button } from '../../../libs/kit/Button';
import { MoreLink } from '../../../libs/kit/MoreLink';
import { buildPath } from '../../../libs/routing/buildPath';
import { useGuideMarks } from '../hooks/useGuideMarks';
import { GuideBlock } from './GuideBlock';
import { GuideSteps } from './GuideSteps';
import './guides.css';

export interface GuideDetailsProps {
  guide: Guide;
  // The mission that ends the chance, when the player may read its name.
  dueMission?: Mission | undefined;
  // Where the place is on the map, when the guide names a point the player may see. Not exact opens the area around it.
  mapLink?: { path: string; isExact: boolean } | undefined;
}

// Everything a guide says, in the order the player needs it. What the sources do not tell has no block.
export function GuideDetails({ guide, dueMission, mapLink }: GuideDetailsProps) {
  const strings = useStrings();
  const marks = useGuideMarks(guide);
  return (
    <>
      {guide.why && <p className="guide-why">{guide.why.text}</p>}
      <GuideBlock
        icon="steps"
        title={strings.guideStepsTitle}
        note={marks ? strings.guideStepsDone(marks.doneSteps.size, guide.steps.length) : undefined}
      >
        <GuideSteps label={strings.guideStepsTitle} steps={guide.steps} marks={marks} />
        {marks && (
          <Button variant={marks.done ? 'secondary' : 'primary'} wide onClick={() => marks.markGuide(!marks.done)}>
            {marks.done ? strings.guideUndo : strings.guideMarkDone}
          </Button>
        )}
      </GuideBlock>
      {guide.tip && (
        <GuideBlock icon="tip" title={strings.guideTipTitle}>
          <p>{guide.tip.text}</p>
        </GuideBlock>
      )}
      {guide.where && (
        <GuideBlock icon="place" title={strings.guideWhereTitle}>
          <p>{guide.where.text}</p>
          {mapLink && (
            <MoreLink to={mapLink.path}>{mapLink.isExact ? strings.guideOpenMap : strings.guideOpenArea}</MoreLink>
          )}
        </GuideBlock>
      )}
      {guide.when && (
        <GuideBlock icon="clock" title={strings.guideWhenTitle}>
          <p>{guide.when.text}</p>
          {dueMission && (
            <MoreLink to={buildPath('mission', { missionId: dueMission.id })}>
              {strings.guideDueMission(dueMission.title)}
            </MoreLink>
          )}
        </GuideBlock>
      )}
      {guide.if_missed && (
        <GuideBlock icon="warning" title={strings.guideMissedTitle} tone="danger">
          <p>{guide.if_missed.text}</p>
        </GuideBlock>
      )}
    </>
  );
}
