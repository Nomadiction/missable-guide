import type { ReactNode } from 'react';

export interface ScreenHeroProps {
  // The screen's title, usually a ScreenTitle, and what stands right under it.
  children: ReactNode;
  // Without one the title stands right on the page. The page of sources names who owns the frames.
  imageUrl?: string | undefined;
  // A line over the title that says what it belongs to, such as the chapter of a mission.
  eyebrow?: string | undefined;
  // Tall for the home screen of a chapter, short for the screens one level deeper.
  size?: 'tall' | 'short';
}

// A title inside the head that is not the screen's heading, as for a chapter opened under a spoiler.
export function ScreenHeroText({ text }: { text: string }) {
  return <p className="kit-screen-title">{text}</p>;
}

// The head of a screen. With a picture the title sits on its darkened lower edge, without one right on the page. The
// picture is decorative: the title says the same in words.
export function ScreenHero({ children, imageUrl, eyebrow, size = 'tall' }: ScreenHeroProps) {
  const words = (
    <>
      {eyebrow && <p className="kit-screen-hero-eyebrow">{eyebrow}</p>}
      {children}
    </>
  );
  if (!imageUrl) {
    return <div className="kit-screen-hero">{words}</div>;
  }
  return (
    <div className="kit-screen-hero" data-picture="" data-size={size}>
      <img className="kit-screen-hero-image" src={imageUrl} alt="" decoding="async" />
      <div className="kit-screen-hero-words">{words}</div>
    </div>
  );
}
