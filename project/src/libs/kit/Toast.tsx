export interface ToastProps {
  text: string;
  actionLabel: string;
  onAction: () => void;
  // Told while the keyboard focus or a mouse rests on it, so it does not leave under the player's hand.
  onHold: (isHeld: boolean) => void;
}

// A short note over the bottom of the screen with one action.
export function Toast({ text, actionLabel, onAction, onHold }: ToastProps) {
  return (
    <div
      className="kit-toast"
      onFocus={() => onHold(true)}
      onBlur={() => onHold(false)}
      onMouseEnter={() => onHold(true)}
      onMouseLeave={() => onHold(false)}
    >
      <span className="kit-toast-text">{text}</span>
      <button className="kit-toast-action" type="button" onClick={onAction}>
        {actionLabel}
      </button>
    </div>
  );
}
