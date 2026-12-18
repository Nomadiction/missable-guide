import type { ReactNode } from 'react';

export interface HeroPicture {
  imageUrl: string;
  // Who owns the picture, said under it: an official frame is used only with its owner named.
  credit: string;
}

export interface ScreenHeroProps {
  // The screen's title, usually a ScreenTitle, laid over the picture or over the tinted band.
  children: ReactNode;
  picture?: HeroPicture | undefined;
}

// A title inside the head that is not the screen's heading, as for a chapter opened under a spoiler.
export function ScreenHeroText({ text }: { text: string }) {
  return <p className="kit-screen-title">{text}</p>;
}

// The picture of a head from an official frame, or none when the screen has no frame.
export function toRockstarFrame(imageUrl: string | undefined, credit: string): HeroPicture | undefined {
  return imageUrl ? { imageUrl, credit } : undefined;
}

// The head of a main screen. With a picture the title sits on its darkened lower edge; without one, on a band tinted
// with the theme's accent. The picture is decorative: the title says the same in words.
export function ScreenHero({ children, picture }: ScreenHeroProps) {
  if (!picture) {
    return <div className="kit-screen-hero">{children}</div>;
  }
  return (
    <figure className="kit-screen-hero" data-picture="">
      <div className="kit-screen-hero-frame">
        <img className="kit-screen-hero-image" src={picture.imageUrl} alt="" decoding="async" />
        <div className="kit-screen-hero-title">{children}</div>
      </div>
      <figcaption className="kit-text-hint">{picture.credit}</figcaption>
    </figure>
  );
}
