import type { Guide, Mission } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { MoreLink } from '../../../libs/kit/MoreLink';
import { buildPath } from '../../../libs/routing/buildPath';
import { useGuideMarks } from '../hooks/useGuideMarks';
import { GuideBlock } from './GuideBlock';
import { GuideProgress } from './GuideProgress';
import './guides.css';

export interface GuideDetailsProps {
  guide: Guide;
  // The mission that ends the chance or holds it, when the player may read its name.
  deadlineMission?: Mission | undefined;
  // Where the place is on the map, when the guide names a point the player may see. Not exact opens the area around it.
  mapLink?: { path: string; isExact: boolean } | undefined;
}

// Everything a guide says, in the order the player needs it: where to go comes before what to do there. What the
// sources do not tell has no block.
export function GuideDetails({ guide, deadlineMission, mapLink }: GuideDetailsProps) {
  const strings = useStrings();
  const marks = useGuideMarks(guide);
  return (
    <>
      {guide.why && <p className="guide-why">{guide.why.text}</p>}
      {guide.where && (
        <GuideBlock icon="place" title={strings.guideWhereTitle}>
          <p>{guide.where.text}</p>
          {mapLink && (
            <MoreLink to={mapLink.path}>{mapLink.isExact ? strings.guideOpenMap : strings.guideOpenArea}</MoreLink>
          )}
        </GuideBlock>
      )}
      <GuideProgress guide={guide} marks={marks} />
      {guide.tip && (
        <GuideBlock icon="tip" title={strings.guideTipTitle}>
          <p>{guide.tip.text}</p>
        </GuideBlock>
      )}
      {guide.when && (
        <GuideBlock icon="clock" title={strings.guideWhenTitle}>
          <p>{guide.when.text}</p>
          {deadlineMission && (
            <MoreLink to={buildPath('mission', { missionId: deadlineMission.id })}>
              {strings.guideDeadlineMission(deadlineMission.title)}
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
