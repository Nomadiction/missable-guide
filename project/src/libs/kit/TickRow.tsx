import { Tick } from './Tick';

export interface TickRowProps {
  number: number;
  text: string;
  done: boolean;
  // Without it the row is only read, as while the ticks are not loaded.
  onChange?: ((done: boolean) => void) | undefined;
}

// A step of a list, ticked by a tap anywhere on it, since the player holds the phone beside a controller.
export function TickRow({ number, text, done, onChange }: TickRowProps) {
  const words = (
    <>
      <Tick number={number} />
      <span className="kit-tick-row-text">{text}</span>
    </>
  );
  return onChange ? (
    <button className="kit-tick-row" type="button" aria-pressed={done} onClick={() => onChange(!done)}>
      {words}
    </button>
  ) : (
    <div className="kit-tick-row">{words}</div>
  );
}
