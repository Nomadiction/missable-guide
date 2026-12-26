import type { ReactNode } from 'react';

// A row of a RowList with a name on the left and its value on the right, such as an action and its buttons.
export function PairRow({ start, end }: { start: ReactNode; end: ReactNode }) {
  return (
    <li className="kit-text-row kit-pair-row">
      <div className="kit-pair-row-start">{start}</div>
      <div className="kit-pair-row-end">{end}</div>
    </li>
  );
}
