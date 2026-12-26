import type { Location, Region } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { LinkRow } from '../../../libs/kit/LinkRow';
import { RowList } from '../../../libs/kit/RowList';
import { TextRow } from '../../../libs/kit/TextRow';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { classifyFactVisibility } from '../../../libs/spoilers/classifyFactVisibility';
import { countPointsIn } from '../helpers/countPointsIn';
import { usePlacePath } from '../hooks/usePlacePath';

export interface PlaceListProps {
  label: string;
  places: Region[];
  points: Location[];
  regionsById: Map<string, Region>;
  settings: AppSettings;
}

// The places of one level with the number of points in each, the same choice as a tap on the scheme.
export function PlaceList({ label, places, points, regionsById, settings }: PlaceListProps) {
  const strings = useStrings();
  const buildPlacePath = usePlacePath();
  return (
    <RowList label={label}>
      {places.map((region) => {
        if (classifyFactVisibility(region, settings) !== 'shown') {
          return <TextRow key={region.id}>{strings.lockedPlace(region.chapter_min)}</TextRow>;
        }
        const pointCount = countPointsIn(region.id, points, regionsById);
        // A place without points still opens to its facts, and "0 points" would read as nothing to see there.
        return (
          <LinkRow
            key={region.id}
            to={buildPlacePath(region.id)}
            title={region.title}
            {...(pointCount > 0 ? { meta: strings.pointCount(pointCount) } : {})}
          />
        );
      })}
    </RowList>
  );
}
