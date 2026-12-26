import { useId, useState, type KeyboardEvent } from 'react';

import { Button } from './Button';
import { VisuallyHidden } from './VisuallyHidden';

export interface CountFieldProps {
  label: string;
  value: number;
  max: number;
  // Words after "+1" for a screen reader, so the button names the counter it raises.
  addOneLabel: string;
  // Shown when a typed number is out of range, such as "From 0 to 24".
  rangeHint: string;
  onChange: (value: number) => void;
}

// A whole number from 0 to max, typed or raised by one. A typed number is sent on Enter or when the field loses
// focus, so "125" is saved once.
export function CountField({ label, value, max, addOneLabel, rangeHint, onChange }: CountFieldProps) {
  const inputId = useId();
  const hintId = `${inputId}-hint`;
  // What the player is typing; null while the field shows the stored value.
  const [draft, setDraft] = useState<string | null>(null);
  const next = draft === null ? value : Number(draft);
  const invalid = draft !== null && (draft === '' || !Number.isInteger(next) || next < 0 || next > max);
  const commit = () => {
    if (draft === null || invalid) {
      return;
    }
    if (next !== value) {
      onChange(next);
    }
    setDraft(null);
  };
  // A tap on a button leaves the focus in the field in Safari, so the typed number may still be waiting here.
  const raised = (invalid ? value : next) + 1;
  const addOne = () => {
    setDraft(null);
    onChange(raised);
  };
  const commitOnEnter = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      commit();
    }
  };
  return (
    <div className="kit-count-field">
      <label htmlFor={inputId}>{label}</label>
      <input
        id={inputId}
        type="number"
        inputMode="numeric"
        min={0}
        max={max}
        value={draft ?? value}
        aria-invalid={invalid}
        aria-describedby={invalid ? hintId : undefined}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={commitOnEnter}
      />
      <Button variant="secondary" disabled={raised > max} onClick={addOne}>
        +1 <VisuallyHidden>{addOneLabel}</VisuallyHidden>
      </Button>
      {invalid && (
        <p className="kit-count-field-hint" id={hintId} role="alert">
          {rangeHint}
        </p>
      )}
    </div>
  );
}
