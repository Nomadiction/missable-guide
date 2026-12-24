import { Tick } from './Tick';

export interface TickRowProps {
  number: number;
  text: string;
  done: boolean;
  // The step to do now, which stands out from those before and after it.
  isCurrent?: boolean;
  // Under the step to do now: how to tick it. The button says the same to a screen reader by itself.
  hint?: string;
  // Without it the row is only read, as while the ticks are not loaded.
  onChange?: ((done: boolean) => void) | undefined;
}

// A step of a list, ticked by a tap anywhere on it, since the player holds the phone beside a controller.
export function TickRow({ number, text, done, isCurrent = false, hint, onChange }: TickRowProps) {
  const words = (
    <>
      <Tick number={number} />
      <span className="kit-tick-row-text">
        {text}
        {hint && onChange && (
          <span className="kit-tick-row-hint" aria-hidden="true">
            {hint}
          </span>
        )}
      </span>
    </>
  );
  return onChange ? (
    <button
      className="kit-tick-row"
      type="button"
      aria-pressed={done}
      aria-current={isCurrent ? 'step' : undefined}
      onClick={() => onChange(!done)}
    >
      {words}
    </button>
  ) : (
    <div className="kit-tick-row">{words}</div>
  );
}
