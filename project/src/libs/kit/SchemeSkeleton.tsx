export interface SchemeSkeletonProps {
  label: string;
  caption: string;
  // The drawing's own height in pixels, from the bundle manifest.
  height: number;
}

// The figure of a scheme still loading: the picture's height and the caption are known, so nothing below moves.
export function SchemeSkeleton({ label, caption, height }: SchemeSkeletonProps) {
  return (
    <figure className="kit-scheme">
      {/* The height is the drawing's own, read from the bundle, so it is set where it is known. */}
      <div className="kit-scheme-placeholder" role="status" aria-label={label} style={{ height }} />
      <figcaption className="kit-text-hint">{caption}</figcaption>
    </figure>
  );
}
