import { VEHICLE_EDITIONS, type VehicleEdition } from './constants/vehicleVocabulary';
import { isOneOf } from './isOneOf';

export function isVehicleEdition(value: string): value is VehicleEdition {
  return isOneOf(VEHICLE_EDITIONS, value);
}
