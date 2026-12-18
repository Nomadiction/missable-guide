import { Link } from 'react-router';

export interface LinkTileProps {
  to: string;
  title: string;
  meta?: string;
  // Address of a decorative picture; without one the tile is plain.
  imageUrl?: string | undefined;
}

// A tile of a TileGrid that opens another screen.
export function LinkTile({ to, title, meta, imageUrl }: LinkTileProps) {
  return (
    <li>
      <Link className={imageUrl ? 'kit-link-tile kit-link-tile-pictured' : 'kit-link-tile'} to={to}>
        {imageUrl && <img className="kit-link-tile-image" src={imageUrl} alt="" decoding="async" />}
        <span className="kit-link-tile-words">
          <span className="kit-link-tile-title">{title}</span>
          {/* The space keeps the title and the count apart in the link's accessible name. */}
          {meta && ' '}
          {meta && <span className="kit-link-tile-meta">{meta}</span>}
        </span>
      </Link>
    </li>
  );
}
