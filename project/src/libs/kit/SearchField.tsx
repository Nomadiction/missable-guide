import { useId } from 'react';

import { Icon } from './Icon';
import { VisuallyHidden } from './VisuallyHidden';

export interface SearchFieldProps {
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
}

export function SearchField({ label, hint, value, onChange }: SearchFieldProps) {
  const inputId = useId();
  const hintId = `${inputId}-hint`;
  return (
    <div className="kit-field">
      <VisuallyHidden>
        <label htmlFor={inputId}>{label}</label>
      </VisuallyHidden>
      <div className="kit-search">
        <Icon name="search" />
        <input
          id={inputId}
          type="search"
          placeholder={label}
          value={value}
          aria-describedby={hint ? hintId : undefined}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
      {hint && (
        <p className="kit-text-hint" id={hintId}>
          {hint}
        </p>
      )}
    </div>
  );
}
