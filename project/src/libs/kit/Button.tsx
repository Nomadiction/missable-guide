import type { ReactNode, Ref } from 'react';

export interface ButtonProps {
  children: ReactNode;
  variant?: 'primary' | 'secondary';
  type?: 'button' | 'submit';
  disabled?: boolean;
  // Makes it a toggle: screen readers say whether it is on, and the label stays the same in both states.
  pressed?: boolean;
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
  pressed,
  describedBy,
  onClick,
  ref,
}: ButtonProps) {
  return (
    <button
      ref={ref}
      className="kit-button"
      data-variant={variant}
      type={type}
      disabled={disabled}
      aria-pressed={pressed}
      aria-describedby={describedBy}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
