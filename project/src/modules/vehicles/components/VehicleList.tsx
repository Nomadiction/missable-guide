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

// A later chapter's vehicle stands after those the player can read about, by its chapter and without its name. An
// ending one links under a numbered neutral name.
export function VehicleList({ label, vehicles, settings }: VehicleListProps) {
  const strings = useStrings();
  const closedUntil = (vehicle: Vehicle) =>
    classifyFactVisibility(vehicle, settings) === 'until-chapter' ? vehicle.chapter_min : 0;
  const sorted = [...vehicles].sort((left, right) => closedUntil(left) - closedUntil(right));
  const endingIds = vehicles
    .filter((vehicle) => classifyFactVisibility(vehicle, settings) === 'ending')
    .map((vehicle) => vehicle.id);
  return (
    <RowList label={label}>
      {sorted.map((vehicle) => {
        const visibility = classifyFactVisibility(vehicle, settings);
        if (visibility === 'until-chapter') {
          return <TextRow key={vehicle.id}>{strings.lockedVehicle(vehicle.chapter_min)}</TextRow>;
        }
        if (visibility === 'ending') {
          // The number keeps the names of two such links apart.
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
            // Most of the list are cars, as its title says, so only what is not one is named.
            {...(isVehicleType(vehicle.type) && vehicle.type !== 'car'
              ? { meta: strings.vehicleTypes[vehicle.type] }
              : {})}
          />
        );
      })}
    </RowList>
  );
}
