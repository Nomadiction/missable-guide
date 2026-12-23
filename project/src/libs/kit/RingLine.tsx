import { ProgressRing } from './ProgressRing';

export interface RingLineProps {
  title: string;
  // The progress in words, such as "24%". The ring only repeats it.
  value: string;
  // From 0 to 1.
  share: number;
}

// The one total of a screen: a large ring and its value in large type. It goes inside a TextRow.
export function RingLine({ title, value, share }: RingLineProps) {
  return (
    <div className="kit-ring-line">
      <ProgressRing share={share} size="large" />
      <div>
        <div>{title}</div>
        <strong className="kit-ring-line-value">{value}</strong>
      </div>
    </div>
  );
}
