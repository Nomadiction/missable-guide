import { indexArtByName } from '../../../libs/art/indexArtByName';

// Official Rockstar frames cut upright for a phone, one WebP per step of the first launch, named by its question. They
// show places and faces from the page of screenshots, so none of them spoils the story.
export const STEP_ART: Readonly<Partial<Record<string, string>>> = indexArtByName(
  import.meta.glob<string>('../assets/steps/*.webp', { eager: true, query: '?url', import: 'default' }),
);
