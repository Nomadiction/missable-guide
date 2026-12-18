// Closed sets of scripts/vehicle_reference.py, in the same order. The interface names each value.
export const VEHICLE_TYPES = ['car', 'motorcycle', 'bicycle', 'boat', 'jetski', 'plane', 'helicopter'] as const;
export const VEHICLE_EDITIONS = ['ultimate', 'preorder', 'gta_plus'] as const;

export type VehicleType = (typeof VEHICLE_TYPES)[number];
export type VehicleEdition = (typeof VEHICLE_EDITIONS)[number];
