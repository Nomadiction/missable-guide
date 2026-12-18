import type { Vehicle } from '../../../libs/bundle/bundleTypes';
import { isVehicleType } from '../../../libs/bundle/isVehicleType';
import { useStrings } from '../../../libs/i18n/useStrings';
import { LinkRow } from '../../../libs/kit/LinkRow';
import { RowList } from '../../../libs/kit/RowList';
import { TextRow } from '../../../libs/kit/TextRow';
import { buildPath } from '../../../libs/routing/buildPath';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { classifyFactVisibility } from '../../../libs/spoilers/classifyFactVisibility';

export interface VehicleListProps {
  label: string;
  vehicles: Vehicle[];
  settings: AppSettings;
}

// A later chapter's vehicle keeps its place without its name; an ending one links under a numbered neutral name.
export function VehicleList({ label, vehicles, settings }: VehicleListProps) {
  const strings = useStrings();
  const endingIds = vehicles
    .filter((vehicle) => classifyFactVisibility(vehicle, settings) === 'ending')
    .map((vehicle) => vehicle.id);
  return (
    <RowList label={label}>
      {vehicles.map((vehicle) => {
        const visibility = classifyFactVisibility(vehicle, settings);
        if (visibility === 'until-chapter') {
          return <TextRow key={vehicle.id}>{strings.lockedVehicle(vehicle.chapter_min)}</TextRow>;
        }
        if (visibility === 'ending') {
          // Its screen opens by a tap; the number keeps the names of two such links apart.
          return (
            <LinkRow
              key={vehicle.id}
              to={buildPath('vehicle', { vehicleId: vehicle.id })}
              title={strings.endingVehicleTitle(endingIds.indexOf(vehicle.id) + 1)}
            />
          );
        }
        return (
          <LinkRow
            key={vehicle.id}
            to={buildPath('vehicle', { vehicleId: vehicle.id })}
            title={vehicle.title}
            {...(isVehicleType(vehicle.type) ? { meta: strings.vehicleTypes[vehicle.type] } : {})}
          />
        );
      })}
    </RowList>
  );
}
