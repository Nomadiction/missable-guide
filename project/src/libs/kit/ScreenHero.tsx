import type { ReactNode } from 'react';

export interface HeroPicture {
  imageUrl: string;
  // Who owns the picture, said on it. Our own pictures have none, an official frame is used only with its owner named.
  credit?: string;
}

export interface ScreenHeroProps {
  // The screen's title, usually a ScreenTitle, and what stands right under it.
  children: ReactNode;
  picture?: HeroPicture | undefined;
  // A line over the title that says what it belongs to, such as the chapter of a mission.
  eyebrow?: string | undefined;
  // Tall for the home screen of a chapter, short for the screens one level deeper. Fill takes whatever height the rest
  // of the screen leaves, for a screen that must fit without scrolling.
  size?: 'tall' | 'short' | 'fill';
  // Drawn over the top of the picture, such as the bars of a step.
  overlay?: ReactNode;
}

// A title inside the head that is not the screen's heading, as for a chapter opened under a spoiler.
export function ScreenHeroText({ text }: { text: string }) {
  return <p className="kit-screen-title">{text}</p>;
}

// The head of a screen. With a picture the title sits on its darkened lower edge, without one right on the page. The
// picture is decorative: the title says the same in words.
export function ScreenHero({ children, picture, eyebrow, size = 'tall', overlay }: ScreenHeroProps) {
  const words = (
    <>
      {eyebrow && <p className="kit-screen-hero-eyebrow">{eyebrow}</p>}
      {children}
    </>
  );
  if (!picture) {
    return <div className="kit-screen-hero">{words}</div>;
  }
  return (
    <figure className="kit-screen-hero" data-picture="" data-size={size}>
      <img className="kit-screen-hero-image" src={picture.imageUrl} alt="" decoding="async" />
      <div className="kit-screen-hero-words">{words}</div>
      {overlay}
      {picture.credit && <figcaption className="kit-screen-hero-credit">{picture.credit}</figcaption>}
    </figure>
  );
}
