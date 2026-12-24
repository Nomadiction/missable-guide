import { useStrings } from '../../../libs/i18n/useStrings';
import { HintText } from '../../../libs/kit/HintText';
import { LegendList } from '../../../libs/kit/LegendList';
import { MoreLink } from '../../../libs/kit/MoreLink';
import { PopoverButton } from '../../../libs/kit/PopoverButton';
import { buildPath } from '../../../libs/routing/buildPath';
import type { DrawnLocation } from '../../../libs/spoilers/selectDrawnLocations';
import { selectLegend } from '../helpers/selectLegend';

export interface MapLegendProps {
  drawn: DrawnLocation[];
  // How many points the level has after the filters, those without a spot included.
  pointCount: number;
}

// What the markers on the map mean, behind a button on the map itself, so the player reads it beside the markers.
export function MapLegend({ drawn, pointCount }: MapLegendProps) {
  const strings = useStrings();
  const legend = selectLegend(drawn, strings.layerName);
  return (
    <PopoverButton icon="about" label={strings.mapLegendTitle}>
      <div className="map-legend">
        {legend.length > 0 && <LegendList label={strings.mapLegendTitle} entries={legend} />}
        {drawn.length > 1 && <HintText>{strings.mapGroupHint}</HintText>}
        <HintText>{strings.mapDoneHint}</HintText>
        <HintText>{strings.mapDrawnHint(drawn.length, pointCount)}</HintText>
        {/* The tiles and the spots are free to use as long as the player can find whose they are from the map. */}
        <MoreLink to={buildPath('sources')}>{strings.mapSourcesLink}</MoreLink>
      </div>
    </PopoverButton>
  );
}
