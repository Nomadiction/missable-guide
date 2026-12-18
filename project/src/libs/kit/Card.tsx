import type { ReactNode } from 'react';

export function Card({ children }: { children: ReactNode }) {
  return <article className="kit-card">{children}</article>;
}
