import { DoneToggle } from '../kit/DoneToggle';
import type { DoneMarkKind } from './selectMarks';
import { useDoneMark } from './useDoneMark';

export interface DoneMarkToggleProps {
  kind: DoneMarkKind;
  id: string;
  label: string;
  // The id of the text the tick belongs to, for a list where every tick has the same name.
  describedBy?: string;
}

// The tick of one record. It appears once the marks are read, so an empty one never stands for a mark not read yet.
export function DoneMarkToggle({ kind, id, label, describedBy }: DoneMarkToggleProps) {
  const mark = useDoneMark(kind, id);
  return (
    mark && (
      <DoneToggle label={label} done={mark.done} onChange={mark.change} {...(describedBy ? { describedBy } : {})} />
    )
  );
}
