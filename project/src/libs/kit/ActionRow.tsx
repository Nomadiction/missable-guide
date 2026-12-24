import type { ReactNode } from 'react';

// The secondary actions of a record side by side, such as a bookmark and sharing. They wrap on a narrow phone.
export function ActionRow({ children }: { children: ReactNode }) {
  return <div className="kit-action-row">{children}</div>;
}
