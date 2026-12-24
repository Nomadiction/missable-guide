import { useId } from 'react';

export interface TextAreaFieldProps {
  label: string;
  value: string;
  // Left out for a text the player only copies.
  onChange?: (value: string) => void;
}

// A long text to paste in or to copy out, such as a code. It is no prose, so nothing corrects or underlines it.
export function TextAreaField({ label, value, onChange }: TextAreaFieldProps) {
  const id = useId();
  return (
    <div className="kit-field">
      <label htmlFor={id}>{label}</label>
      <textarea
        id={id}
        rows={3}
        value={value}
        readOnly={!onChange}
        autoCapitalize="none"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        onChange={(event) => onChange?.(event.target.value)}
        onFocus={(event) => !onChange && event.target.select()}
      />
    </div>
  );
}
