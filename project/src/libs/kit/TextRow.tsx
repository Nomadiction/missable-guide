import type { ReactNode } from 'react';

// A row of a RowList that only says something and opens nothing, such as a topic still closed by spoilers.
export function TextRow({ children }: { children: ReactNode }) {
  return <li className="kit-text-row">{children}</li>;
}
