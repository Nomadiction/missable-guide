import { ICON_TILE_TONES, type TileIconName } from './constants/icons';
import { Icon } from './Icon';

// A white icon on a coloured plate, the mark of a section in a row list.
export function IconTile({ name }: { name: TileIconName }) {
  return (
    <span className="kit-icon-tile" data-tone={ICON_TILE_TONES[name]}>
      <Icon name={name} />
    </span>
  );
}
