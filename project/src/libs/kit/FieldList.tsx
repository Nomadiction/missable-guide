import type { ReactNode } from 'react';

export interface FieldListItem {
  term: string;
  value: ReactNode;
}

// Named properties of one record, such as who gives a mission and when it is gone, read as term and value.
export function FieldList({ items }: { items: FieldListItem[] }) {
  return (
    <dl className="kit-field-list">
      {items.map((item) => (
        <div key={item.term} className="kit-field-list-row">
          <dt>{item.term}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
