import { useState } from 'react';

import type { Location } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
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

// The picture of a map level: the gtadb tiles with the level's points and what their colours mean, or the scheme of
// plates when the tiles cannot be loaded. A tapped marker shows its card over the bottom of the map.
export function MapPicture({ points, framePoints, settings, schemeFile, schemeHeight, attribution }: MapPictureProps) {
  const strings = useStrings();
  const [tilesFailed, setTilesFailed] = useState(false);
  const [pickedId, setPickedId] = useState<string | null>(null);
  if (tilesFailed) {
    return schemeFile ? (
      <MapScheme fileName={schemeFile} caption={strings.mapAttribution(attribution)} height={schemeHeight} />
    ) : null;
  }
  const drawnPoints = selectDrawnPoints(points, settings);
  const drawnIds = new Set(drawnPoints.map(({ id }) => id));
  const picked = pickedId !== null && drawnIds.has(pickedId) ? points.find(({ id }) => id === pickedId) : undefined;
  const legend = selectLegend(
    points.filter(({ id }) => drawnIds.has(id)),
    strings.layerName,
  );
  return (
    <TileMap
      points={drawnPoints}
      frame={selectDrawnPoints(framePoints, settings)}
      pickedId={picked?.id ?? null}
      onPick={setPickedId}
      onClearPick={() => setPickedId(null)}
      onFail={() => setTilesFailed(true)}
      caption={strings.mapTilesCaption(attribution, drawnPoints.length, points.length)}
      overlay={picked && <LocationList label={strings.mapPickedTitle} locations={[picked]} settings={settings} />}
      legend={legend.length > 0 && <LegendList label={strings.mapLegendTitle} entries={legend} />}
    />
  );
}
