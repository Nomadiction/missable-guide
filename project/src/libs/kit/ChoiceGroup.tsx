import { useId, useLayoutEffect, useRef } from 'react';

import { scrollToCheckedChoice } from './scrollToCheckedChoice';
import { useSidewaysWheel } from './useSidewaysWheel';

export interface Choice<T extends string> {
  value: T;
  label: string;
  // Language of a label written in another language than the screen, so a screen reader says it right.
  lang?: string;
}

export interface ChoiceGroupProps<T extends string> {
  legend: string;
  choices: Choice<T>[];
  value: T;
  onChange: (value: T) => void;
  hint?: string;
  // Chips fit a long list, such as the map's layers, into one line a finger or a wheel scrolls. For a mouse they wrap
  // where they cover nothing. Segments are for two or three short answers.
  look?: 'list' | 'chips' | 'segments';
}

export function ChoiceGroup<T extends string>({
  legend,
  choices,
  value,
  onChange,
  hint,
  look = 'list',
}: ChoiceGroupProps<T>) {
  const name = useId();
  const hintId = `${name}-hint`;
  const listRef = useRef<HTMLDivElement>(null);
  useSidewaysWheel(listRef);
  // A choice read from the address may stand past the edge of a row of chips, where nobody would see it is on.
  useLayoutEffect(() => {
    if (listRef.current) {
      scrollToCheckedChoice(listRef.current);
    }
  }, [value]);
  return (
    <fieldset className="kit-fieldset" data-look={look} aria-describedby={hint ? hintId : undefined}>
      <legend>{legend}</legend>
      {hint && (
        <p className="kit-text-hint" id={hintId}>
          {hint}
        </p>
      )}
      <div className="kit-choice-list" ref={listRef}>
        {choices.map((choice) => {
          const inputId = `${name}-${choice.value}`;
          return (
            <div className="kit-choice" key={choice.value}>
              <input
                id={inputId}
                type="radio"
                name={name}
                value={choice.value}
                checked={choice.value === value}
                onChange={() => onChange(choice.value)}
              />
              <label htmlFor={inputId} lang={choice.lang}>
                {choice.label}
              </label>
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}
