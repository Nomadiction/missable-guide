import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';

export interface SchemeFigureProps {
  // SVG markup from our own bundle, drawn in currentColor so it follows the theme.
  markup: string;
  caption: string;
  // Said after the caption while the picture is wider than its box, since a phone shows no scrollbar until a swipe.
  widerHint: string;
  // Called with the `data-place` of the tapped plate.
  onPick: (placeId: string) => void;
}

// A picture built from our own data at bundle time, with a caption under it. The picture is decorative: the screen
// lists the same places as links, so a keyboard and a screen reader never need it.
export function SchemeFigure({ markup, caption, widerHint, onPick }: SchemeFigureProps) {
  const pictureRef = useRef<HTMLDivElement>(null);
  const [isWider, setIsWider] = useState(false);
  // The scheme carries only a viewBox, so it would stretch to the width of the screen. One unit per pixel keeps
  // the labels at their drawn size.
  useLayoutEffect(() => {
    const svg = pictureRef.current?.querySelector('svg');
    const box = svg?.viewBox.baseVal;
    if (svg && box && box.width > 0) {
      svg.setAttribute('width', String(box.width));
      svg.setAttribute('height', String(box.height));
    }
  }, [markup]);
  // An observer reads the box width after the browser's layout, so opening the map forces no extra layout.
  useEffect(() => {
    const picture = pictureRef.current;
    const schemeWidth = picture?.querySelector('svg')?.viewBox.baseVal.width ?? 0;
    if (!picture || schemeWidth <= 0) {
      setIsWider(false);
      return undefined;
    }
    const observer = new ResizeObserver(([entry]) => {
      if (entry) {
        setIsWider(schemeWidth > entry.contentRect.width);
      }
    });
    observer.observe(picture);
    return () => observer.disconnect();
  }, [markup]);
  const pick = (event: MouseEvent<HTMLDivElement>) => {
    const plate = (event.target as Element).closest('[data-place]');
    const placeId = plate?.getAttribute('data-place');
    if (placeId) {
      onPick(placeId);
    }
  };
  return (
    <figure className="kit-scheme">
      {/* The markup is our own build output, never text from a player or another site. */}
      <div
        className="kit-scheme-picture"
        ref={pictureRef}
        aria-hidden="true"
        onClick={pick}
        dangerouslySetInnerHTML={{ __html: markup }}
      />
      <figcaption className="kit-text-hint">
        {caption}
        {/* The picture is hidden from a screen reader, so a hint about scrolling it is too. */}
        {isWider && <span aria-hidden="true"> {widerHint}</span>}
      </figcaption>
    </figure>
  );
}
