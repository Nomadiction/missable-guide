export interface TokenSwatchProps {
  token: string;
}

// A colour token drawn by name on the living reference, so a palette change shows up there first.
export function TokenSwatch({ token }: TokenSwatchProps) {
  return (
    <li className="kit-token">
      <span className="kit-token-swatch" style={{ background: `var(${token})` }} aria-hidden="true" />
      <code>{token}</code>
    </li>
  );
}
