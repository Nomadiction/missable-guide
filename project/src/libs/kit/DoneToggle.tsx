import { IconToggle } from './IconToggle';

export interface DoneToggleProps {
  label: string;
  done: boolean;
  // The id of the text the tick belongs to, for a list where every tick has the same name.
  describedBy?: string;
  onChange: (done: boolean) => void;
}

// The round tick of a to-do list: an empty ring until the thing is done.
export function DoneToggle({ done, onChange, ...toggle }: DoneToggleProps) {
  return <IconToggle {...toggle} icon="todo" pressedIcon="done" pressed={done} onClick={() => onChange(!done)} />;
}
