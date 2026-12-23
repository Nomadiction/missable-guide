export interface ButtonRowProps {
  title: string;
  meta?: string;
  onClick: () => void;
}

// A row of a RowList that acts on the screen it is on, so it has no chevron: that one says another screen opens.
export function ButtonRow({ title, meta, onClick }: ButtonRowProps) {
  return (
    <li>
      <button className="kit-link-row kit-button-row" type="button" onClick={onClick}>
        <span className="kit-link-row-title">{title}</span>
        {/* The space keeps the title and the meta apart in the button's accessible name. */}
        {meta && ' '}
        {meta && <span className="kit-link-row-meta">{meta}</span>}
      </button>
    </li>
  );
}
