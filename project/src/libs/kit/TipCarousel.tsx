export interface TipCarouselItem {
  id: string;
  text: string;
}

export interface TipCarouselProps {
  label: string;
  items: TipCarouselItem[];
}

const NUMBER_WIDTH = 2;

// Short pieces of advice in the order to take them, one card each. The row takes focus, so the arrow keys scroll it.
export function TipCarousel({ label, items }: TipCarouselProps) {
  return (
    <ol className="kit-carousel" aria-label={label} tabIndex={0}>
      {items.map((item, index) => (
        <li key={item.id}>
          <div className="kit-tip">
            {/* The list already tells a screen reader the position. */}
            <span className="kit-tip-number" aria-hidden="true">
              {String(index + 1).padStart(NUMBER_WIDTH, '0')}
            </span>
            {item.text}
          </div>
        </li>
      ))}
    </ol>
  );
}
