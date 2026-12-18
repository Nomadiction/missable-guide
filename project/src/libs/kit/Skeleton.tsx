export interface SkeletonProps {
  label: string;
  lines?: number | undefined;
}

const DEFAULT_LINES = 6;

// Grey bars in the shape of a list of rows, with the wait named for a screen reader.
export function Skeleton({ label, lines = DEFAULT_LINES }: SkeletonProps) {
  return (
    <div role="status" aria-label={label}>
      {Array.from({ length: lines }, (_, index) => (
        <div className="kit-skeleton-line" key={index} />
      ))}
    </div>
  );
}
