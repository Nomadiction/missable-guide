import { ProgressRing } from './ProgressRing';

export interface HeroStatProps {
  // From 0 to 1.
  share: number;
  // What is left, in words. The ring only repeats it.
  value: string;
  note?: string | undefined;
}

// How far the player has got with the screen's subject, under the title of its head.
export function HeroStat({ share, value, note }: HeroStatProps) {
  return (
    <div className="kit-hero-stat">
      <ProgressRing share={share} />
      <p>
        <strong>{value}</strong>
        {note && ' '}
        {note}
      </p>
    </div>
  );
}
