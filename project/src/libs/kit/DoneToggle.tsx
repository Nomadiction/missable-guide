import { Tick } from './Tick';
import { VisuallyHidden } from './VisuallyHidden';

export interface DoneToggleProps {
  label: string;
  done: boolean;
  // The id of the text the tick belongs to, for a list where every tick has the same name.
  describedBy?: string;
  // Worded shows the label beside the ring, for a card with room for it.
  look?: 'round' | 'worded';
  onChange: (done: boolean) => void;
}

// The round tick of a to-do list: an empty ring until the thing is done.
export function DoneToggle({ label, done, describedBy, look = 'round', onChange }: DoneToggleProps) {
  return (
    <button
      className={look === 'worded' ? 'kit-worded-toggle' : 'kit-icon-toggle'}
      type="button"
      aria-pressed={done}
      aria-describedby={describedBy}
      onClick={() => onChange(!done)}
    >
      <Tick />
      {look === 'worded' ? label : <VisuallyHidden>{label}</VisuallyHidden>}
    </button>
  );
}
