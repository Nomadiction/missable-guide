import type { ReactNode } from 'react';

export interface RecordActionsProps {
  children: ReactNode;
}

// The controls a record screen opens with (a done mark, a bookmark), stacked with one gap between them and one
// section gap before the content they act on.
export function RecordActions({ children }: RecordActionsProps) {
  return <div className="kit-record-actions">{children}</div>;
}
