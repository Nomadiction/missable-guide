export interface BadgeProps {
  text: string;
  tone?: 'neutral' | 'accent' | 'warning' | 'danger';
}

// Badges sit in a BadgeList, so each one is a list item.
export function Badge({ text, tone = 'neutral' }: BadgeProps) {
  return (
    <li className="kit-badge" data-tone={tone}>
      {text}
    </li>
  );
}
