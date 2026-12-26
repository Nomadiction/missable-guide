import { useId } from 'react';

import type { Guide, Location } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { Badge } from '../../../libs/kit/Badge';
import { BadgeList } from '../../../libs/kit/BadgeList';
import { Card } from '../../../libs/kit/Card';
import { MoreLink } from '../../../libs/kit/MoreLink';
import { TextButton } from '../../../libs/kit/TextButton';
import { DoneMarkToggle } from '../../../libs/progress/DoneMarkToggle';
import { buildPath } from '../../../libs/routing/buildPath';
import { ShareLink } from '../../../libs/share/ShareLink';
import { GTADB_ANCHOR } from '../constants/mapPlaces';

export interface PointCardProps {
  location: Location;
  // The guides that lead here.
  guides: Guide[];
  // The card of the one picked point has room for a tick with words, a card in a list has a round one in its corner.
  tick: 'round' | 'worded';
  // Leads to the point on the map: an address from another screen, a press from the lists under the map.
  // Left out for a point the map does not draw or shows already.
  onMap?: string | (() => void) | undefined;
}

// One point: the words that find it in the game, its tick and the guides that lead to it.
export function PointCard({ location, guides, tick, onMap }: PointCardProps) {
  const strings = useStrings();
  const titleId = useId();
  const doneToggle =
    tick === 'worded' ? (
      <DoneMarkToggle kind="locations" id={location.id} label={strings.done} look="worded" describedBy={titleId} />
    ) : (
      <DoneMarkToggle kind="locations" id={location.id} label={strings.doneNamed(location.title)} />
    );
  return (
    <Card action={tick === 'round' ? doneToggle : undefined}>
      <p>
        <strong id={titleId}>{location.title}</strong>
      </p>
      <p>{location.landmark_hint}</p>
      <BadgeList label={strings.recordTags}>
        <Badge text={strings.layerName(location.layer)} />
        {location.coord_source === GTADB_ANCHOR && <Badge text={strings.approximatePlace} />}
        {location.disputed && <Badge text={strings.disputed} tone="danger" />}
      </BadgeList>
      {tick === 'worded' && doneToggle}
      {guides.length > 0 && <PointGuides guides={guides} />}
      <div className="map-point-actions">
        {typeof onMap === 'string' && <MoreLink to={onMap}>{strings.guideOpenMap}</MoreLink>}
        {typeof onMap === 'function' && (
          <TextButton icon="place" describedBy={titleId} onClick={onMap}>
            {strings.guideOpenMap}
          </TextButton>
        )}
        {tick === 'worded' && <ShareLink kind="point" id={location.id} text={location.title} describedBy={titleId} />}
      </div>
    </Card>
  );
}

// What to do at the point, each a link of its own row, since one place may have a dozen.
function PointGuides({ guides }: { guides: Guide[] }) {
  const strings = useStrings();
  const titleId = useId();
  return (
    <>
      <p id={titleId} className="map-point-guides-title">
        {strings.pointGuides}
      </p>
      <ul aria-labelledby={titleId} className="map-point-guides">
        {guides.map((guide) => (
          <li key={guide.id}>
            <MoreLink to={buildPath('guide', { guideId: guide.id })}>{guide.title}</MoreLink>
          </li>
        ))}
      </ul>
    </>
  );
}
