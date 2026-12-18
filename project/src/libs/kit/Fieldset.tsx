import type { ReactNode } from 'react';

export interface FieldsetProps {
  legend: string;
  children: ReactNode;
}

export function Fieldset({ legend, children }: FieldsetProps) {
  return (
    <fieldset className="kit-fieldset">
      <legend>{legend}</legend>
      {children}
    </fieldset>
  );
}
