// Game menu levels joined the way the game's own breadcrumbs read: "Settings > Control Scheme".
const MENU_PATH_SEPARATOR = ' > ';

export function joinMenuPath(path: string[]): string {
  return path.join(MENU_PATH_SEPARATOR);
}
