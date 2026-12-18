import type { ControlBinding } from '../../../libs/bundle/bundleTypes';
import { PairRow } from '../../../libs/kit/PairRow';
import { RowList } from '../../../libs/kit/RowList';
import { ControllerInputView } from './ControllerInputView';
import { DisputedMark } from './DisputedMark';

// Bindings of one context: the action on the left, the buttons on the right, a disputed one marked.
export function BindingList({ label, bindings }: { label: string; bindings: ControlBinding[] }) {
  return (
    <RowList label={label}>
      {bindings.map((binding) => (
        <PairRow
          key={binding.id}
          start={
            <>
              {binding.action}
              {binding.disputed && <DisputedMark />}
            </>
          }
          end={<ControllerInputView input={binding.input} />}
        />
      ))}
    </RowList>
  );
}
