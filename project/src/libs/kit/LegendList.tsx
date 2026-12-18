import type { IconTileTone } from './constants/icons';

export interface LegendEntry {
  tone: IconTileTone;
  label: string;
}

export interface LegendListProps {
  label: string;
  entries: LegendEntry[];
}

// What each marker colour means, under a picture of coloured markers. It reads as a plain list, so a screen reader
// hears the names even though the picture itself is hidden.
export function LegendList({ label, entries }: LegendListProps) {
  return (
    <ul className="kit-legend" aria-label={label}>
      {entries.map((entry) => (
        <li key={entry.tone} className="kit-legend-entry">
          <span className="kit-legend-dot" data-tone={entry.tone} aria-hidden="true" />
          {entry.label}
        </li>
      ))}
    </ul>
  );
}
