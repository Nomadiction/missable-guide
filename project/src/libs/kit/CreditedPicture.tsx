export interface CreditedPictureProps {
  imageUrl: string;
  // Who owns the picture, said under it: an official frame is used only with its owner named.
  credit: string;
}

// A decorative picture over a screen. The screen says the same in words, so the picture has no alternative text.
export function CreditedPicture({ imageUrl, credit }: CreditedPictureProps) {
  return (
    <figure className="kit-credited-picture">
      <img className="kit-credited-picture-image" src={imageUrl} alt="" decoding="async" />
      <figcaption className="kit-text-hint">{credit}</figcaption>
    </figure>
  );
}
