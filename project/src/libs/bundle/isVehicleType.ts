import { VEHICLE_TYPES, type VehicleType } from './constants/vehicleVocabulary';
import { isOneOf } from './isOneOf';

export function isVehicleType(value: string): value is VehicleType {
  return isOneOf(VEHICLE_TYPES, value);
}
