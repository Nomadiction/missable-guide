import { indexArtByName } from '../../../libs/art/indexArtByName';

// Official Rockstar frames of places, one WebP per place named by its id. A place without a file shows no picture.
export const PLACE_ART: Readonly<Partial<Record<string, string>>> = indexArtByName(
  import.meta.glob<string>('../assets/places/*.webp', { eager: true, query: '?url', import: 'default' }),
);
