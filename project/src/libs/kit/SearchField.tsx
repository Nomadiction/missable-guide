import { useId } from 'react';

export interface SearchFieldProps {
  label: string;
  hint: string;
  value: string;
  onChange: (value: string) => void;
}

export function SearchField({ label, hint, value, onChange }: SearchFieldProps) {
  const inputId = useId();
  const hintId = `${inputId}-hint`;
  return (
    <div className="kit-field">
      <label htmlFor={inputId}>{label}</label>
      <p className="kit-text-hint" id={hintId}>
        {hint}
      </p>
      <input
        id={inputId}
        type="search"
        value={value}
        aria-describedby={hintId}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}
