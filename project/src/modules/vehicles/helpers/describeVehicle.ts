import type { Chapter, Vehicle } from '../../../libs/bundle/bundleTypes';
import { isVehicleEdition } from '../../../libs/bundle/isVehicleEdition';
import { isVehicleType } from '../../../libs/bundle/isVehicleType';
import type { Strings } from '../../../libs/i18n/constants/strings';
import type { FieldListItem } from '../../../libs/kit/FieldList';

const PART_SEPARATOR = ' ';

// The lines of a vehicle card, each left out when the bundle does not know it, as the manual's vehicle table says.
export function describeVehicle(
  vehicle: Vehicle,
  chaptersById: Map<string, Chapter>,
  strings: Strings,
): FieldListItem[] {
  const lines: FieldListItem[] = [];
  if (isVehicleType(vehicle.type)) {
    lines.push({ term: strings.vehicleTypeTerm, value: strings.vehicleTypes[vehicle.type] });
  }
  const availability = describeAvailability(vehicle, chaptersById, strings);
  if (availability) {
    lines.push({ term: strings.vehicleAvailableTerm, value: availability });
  }
  lines.push({ term: strings.vehicleRegistrationTerm, value: describeRegistration(vehicle, strings) });
  const edition = vehicle.edition;
  if (edition === undefined) {
    lines.push({ term: strings.vehicleEditionTerm, value: strings.vehicleAnyEdition });
  } else if (isVehicleEdition(edition)) {
    lines.push({ term: strings.vehicleEditionTerm, value: strings.vehicleEditions[edition] });
  }
  return lines;
}

function describeAvailability(vehicle: Vehicle, chaptersById: Map<string, Chapter>, strings: Strings): string {
  const from = chaptersById.get(vehicle.available_from ?? '');
  const until = chaptersById.get(vehicle.available_until ?? '');
  return [
    ...(from ? [strings.vehicleFromChapter(from.number)] : []),
    ...(until ? [strings.vehicleUntilChapter(until.number)] : []),
  ].join(PART_SEPARATOR);
}

function describeRegistration(vehicle: Vehicle, strings: Strings): string {
  if (!vehicle.registrable) {
    return strings.vehicleNotRegistrable;
  }
  const price = vehicle.registration_price;
  if (price === undefined) {
    return strings.vehicleRegistrationUnknown;
  }
  return price === 0 ? strings.vehicleRegistrationFree : strings.vehicleRegistrationPrice(price);
}
