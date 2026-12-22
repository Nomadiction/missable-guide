import type { IconName, IconTileTone } from './constants/icons';
import { Icon } from './Icon';

export interface LegendEntry {
  icon: IconName;
  tone: IconTileTone;
  label: string;
}

export interface LegendListProps {
  label: string;
  entries: LegendEntry[];
}

// What each marker icon means, under a picture of markers. A plain list with a name, whether or not
// the picture above it is hidden from a screen reader.
export function LegendList({ label, entries }: LegendListProps) {
  return (
    <ul className="kit-legend" aria-label={label}>
      {entries.map((entry) => (
        <li key={entry.label} className="kit-legend-entry">
          <span className="kit-legend-dot" data-tone={entry.tone} aria-hidden="true">
            <Icon name={entry.icon} />
          </span>
          {entry.label}
        </li>
      ))}
    </ul>
  );
}
