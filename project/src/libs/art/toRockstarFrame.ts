import type { HeroPicture } from '../kit/ScreenHero';

// The picture of a head from an official frame, or none when the screen has no frame. A frame is never shown without
// naming its owner.
export function toRockstarFrame(imageUrl: string | undefined, credit: string): HeroPicture | undefined {
  return imageUrl ? { imageUrl, credit } : undefined;
}
