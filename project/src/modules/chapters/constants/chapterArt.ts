import { indexArtByName } from '../../../libs/art/indexArtByName';

// Official Rockstar frames of chapters, one WebP per chapter named by its id. A chapter without a file shows none.
export const CHAPTER_ART: Readonly<Partial<Record<string, string>>> = indexArtByName(
  import.meta.glob<string>('../assets/frames/*.webp', { eager: true, query: '?url', import: 'default' }),
);
