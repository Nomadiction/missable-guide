import { useId } from 'react';

export interface SwitchFieldProps {
  label: string;
  // What happens when it is on, for a setting whose name alone does not tell.
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

// A setting that is on or off, as a row with a switch at its end.
export function SwitchField({ label, hint, checked, onChange }: SwitchFieldProps) {
  const inputId = useId();
  const hintId = `${inputId}-hint`;
  return (
    <div className="kit-switch-field">
      <label htmlFor={inputId}>{label}</label>
      {hint && (
        <p className="kit-text-hint" id={hintId}>
          {hint}
        </p>
      )}
      <input
        id={inputId}
        type="checkbox"
        role="switch"
        checked={checked}
        aria-describedby={hint ? hintId : undefined}
        onChange={(event) => onChange(event.target.checked)}
      />
    </div>
  );
}
