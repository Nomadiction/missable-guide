import { useId, type ReactNode } from 'react';

export interface SectionProps {
  title: string;
  children: ReactNode;
}

export function Section({ title, children }: SectionProps) {
  const headingId = useId();
  return (
    <section className="kit-section" aria-labelledby={headingId}>
      <h2 className="kit-section-title" id={headingId}>
        {title}
      </h2>
      {children}
    </section>
  );
}
