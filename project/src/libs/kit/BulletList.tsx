export interface BulletListItem {
  id: string;
  text: string;
}

// Short pieces of advice read in order, none of which opens anything.
export function BulletList({ label, items }: { label: string; items: BulletListItem[] }) {
  return (
    <ul className="kit-bullet-list" aria-label={label}>
      {items.map((item) => (
        <li key={item.id}>{item.text}</li>
      ))}
    </ul>
  );
}
