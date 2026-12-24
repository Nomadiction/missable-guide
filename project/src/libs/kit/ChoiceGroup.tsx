import { useId, useLayoutEffect, useRef } from 'react';

import type { IconName, IconTileTone } from './constants/icons';
import { Icon } from './Icon';
import { scrollToCheckedChoice } from './scrollToCheckedChoice';
import { useSidewaysWheel } from './useSidewaysWheel';

export interface Choice<T extends string> {
  value: T;
  label: string;
  // Language of a label written in another language than the screen, so a screen reader says it right.
  lang?: string;
  // For chips: the marker this choice stands for, and how many things it leaves in sight.
  mark?: { icon: IconName; tone: IconTileTone } | undefined;
  count?: number;
}

export interface ChoiceGroupProps<T extends string> {
  legend: string;
  // For a screen whose title already says the legend.
  isLegendHidden?: boolean;
  choices: readonly Choice<T>[];
  value: T;
  onChange: (value: T) => void;
  hint?: string;
  // Chips fit a long list, such as the map's layers, into one line a finger or a wheel scrolls. For a mouse they wrap
  // where they cover nothing. Segments are for two or three short answers, a grid for up to a dozen short ones, the
  // first of them across the whole row.
  look?: 'list' | 'chips' | 'segments' | 'grid';
}

export function ChoiceGroup<T extends string>({
  legend,
  isLegendHidden = false,
  choices,
  value,
  onChange,
  hint,
  look = 'list',
}: ChoiceGroupProps<T>) {
  const name = useId();
  const hintId = `${name}-hint`;
  const listRef = useRef<HTMLDivElement>(null);
  const hintText = hint && (
    <p className="kit-text-hint" id={hintId}>
      {hint}
    </p>
  );
  useSidewaysWheel(listRef);
  // A choice read from the address may stand past the edge of a row of chips, where nobody would see it is on.
  useLayoutEffect(() => {
    if (listRef.current) {
      scrollToCheckedChoice(listRef.current);
    }
  }, [value]);
  return (
    <fieldset className="kit-fieldset" data-look={look} aria-describedby={hint ? hintId : undefined}>
      <legend className={isLegendHidden ? 'kit-visually-hidden' : undefined}>{legend}</legend>
      {look !== 'segments' && hintText}
      <div className="kit-choice-list" ref={listRef}>
        {choices.map((choice) => {
          const inputId = `${name}-${choice.value}`;
          const labelId = `${inputId}-label`;
          const countId = `${inputId}-count`;
          return (
            <div className="kit-choice" key={choice.value}>
              <input
                id={inputId}
                type="radio"
                name={name}
                value={choice.value}
                checked={choice.value === value}
                // The count describes the choice, so its name stays the word a player says to a voice control.
                aria-labelledby={labelId}
                aria-describedby={choice.count === undefined ? undefined : countId}
                onChange={() => onChange(choice.value)}
              />
              <label htmlFor={inputId} lang={choice.lang}>
                {choice.mark && (
                  <span className="kit-legend-dot" data-tone={choice.mark.tone} aria-hidden="true">
                    <Icon name={choice.mark.icon} />
                  </span>
                )}
                <span id={labelId}>{choice.label}</span>
                {choice.count !== undefined && (
                  <span className="kit-choice-count" id={countId}>
                    {choice.count}
                  </span>
                )}
              </label>
            </div>
          );
        })}
      </div>
      {/* The hint of segments changes with the pick, so above them it could move them from under the finger. */}
      {look === 'segments' && hintText}
    </fieldset>
  );
}
