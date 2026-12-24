import type { ReactNode, Ref } from 'react';

export interface ButtonProps {
  children: ReactNode;
  variant?: 'primary' | 'secondary';
  type?: 'button' | 'submit';
  disabled?: boolean;
  // As wide as the column, for the one main action of a screen.
  wide?: boolean;
  // Makes it a toggle: screen readers say whether it is on, and the label stays the same in both states.
  pressed?: boolean;
  // Set for a button that shows more of something: whether it does now, and the id of what it changes.
  expanded?: boolean;
  controls?: string;
  // The id of the text the button acts on, for a screen with several buttons of the same name.
  describedBy?: string;
  onClick?: () => void;
  // For a screen that moves focus onto the button, for example when the button it replaced is gone.
  ref?: Ref<HTMLButtonElement>;
}

export function Button({
  children,
  variant = 'primary',
  type = 'button',
  disabled = false,
  wide = false,
  pressed,
  expanded,
  controls,
  describedBy,
  onClick,
  ref,
}: ButtonProps) {
  return (
    <button
      ref={ref}
      className="kit-button"
      data-variant={variant}
      data-wide={wide ? '' : undefined}
      type={type}
      disabled={disabled}
      aria-pressed={pressed}
      aria-expanded={expanded}
      aria-controls={controls}
      aria-describedby={describedBy}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
