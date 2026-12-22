import { useState } from 'react';

import type { Location } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { HintText } from '../../../libs/kit/HintText';
import { LegendList } from '../../../libs/kit/LegendList';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { TileMap } from '../../../libs/tileMap/TileMap';
import { selectDrawnPoints } from '../helpers/selectDrawnPoints';
import { selectLegend } from '../helpers/selectLegend';
import { LocationList } from './LocationList';
import { MapScheme } from './MapScheme';

export interface MapPictureProps {
  // The points of the level on screen after the filters, those without a spot included, so the caption counts them.
  points: Location[];
  // Every point of the level whatever the filters, so a layer with no spot here still opens on this place.
  framePoints: Location[];
  settings: AppSettings;
  schemeFile: string | undefined;
  schemeHeight: number | undefined;
  attribution: string;
}

// The picture of a map level: the gtadb tiles with the level's points and what their icons mean, or the scheme of
// plates when the tiles cannot be loaded. A tapped marker shows its card over the bottom of the map,
// and a tapped spot with several points shows all of theirs.
export function MapPicture({ points, framePoints, settings, schemeFile, schemeHeight, attribution }: MapPictureProps) {
  const strings = useStrings();
  const [tilesFailed, setTilesFailed] = useState(false);
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  if (tilesFailed) {
    return schemeFile ? (
      <MapScheme fileName={schemeFile} caption={strings.mapAttribution(attribution)} height={schemeHeight} />
    ) : null;
  }
  const drawnPoints = selectDrawnPoints(points, settings);
  const drawnIds = new Set(drawnPoints.map(({ id }) => id));
  // A point a filter hides is let go, so its card does not come back on its own with the filter off.
  if (pickedIds.some((id) => !drawnIds.has(id))) {
    setPickedIds(pickedIds.filter((id) => drawnIds.has(id)));
  }
  const drawnLocations = points.filter(({ id }) => drawnIds.has(id));
  const picked = drawnLocations.filter(({ id }) => pickedIds.includes(id));
  const legend = selectLegend(drawnLocations, strings.layerName);
  return (
    <TileMap
      points={drawnPoints}
      frame={selectDrawnPoints(framePoints, settings)}
      pickedIds={picked.map(({ id }) => id)}
      onPick={setPickedIds}
      onClearPick={() => setPickedIds([])}
      onFail={() => setTilesFailed(true)}
      caption={strings.mapTilesCaption(attribution, drawnPoints.length, points.length)}
      overlay={
        picked.length > 0 && (
          <LocationList label={strings.mapPickedTitle(picked.length)} locations={picked} settings={settings} />
        )
      }
      overlayTitle={strings.mapPickedTitle(picked.length)}
      legend={
        legend.length > 0 && (
          <>
            <LegendList label={strings.mapLegendTitle} entries={legend} />
            {drawnPoints.length > 1 && <HintText>{strings.mapGroupHint}</HintText>}
          </>
        )
      }
    />
  );
}
