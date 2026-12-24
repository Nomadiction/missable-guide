export const ICON_VIEW_BOX = '0 0 24 24';
// Own outline drawings on a 24 px grid, stroked in the text colour, so no icon set of another product is shipped.
export const ICON_PATHS = {
  search: 'M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14zM16.5 16.5L21 21',
  settings:
    'M19 10.3L21.5 10.7L21.5 13.3L19 13.7L18.2 15.7L19.7 17.8L17.8 19.7L15.7 18.2L13.7 19L13.3 21.5L10.7 21.5L10.3 19L8.3 18.2L6.2 19.7L4.3 17.8L5.8 15.7L5 13.7L2.5 13.3L2.5 10.7L5 10.3L5.8 8.3L4.3 6.2L6.2 4.3L8.3 5.8L10.3 5L10.7 2.5L13.3 2.5L13.7 5L15.7 5.8L17.8 4.3L19.7 6.2L18.2 8.3ZM12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z',
  chapter: 'M5 4.5A1.5 1.5 0 0 1 6.5 3H19v14H6.5A1.5 1.5 0 0 0 5 18.5zM5 18.5A1.5 1.5 0 0 0 6.5 20H19v-3',
  map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',
  reference: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  progress: 'M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M11 6h9M11 12h9M11 18h9',
  filters: 'M4 5h16l-6.2 7.2V19l-3.6-2v-4.8z',
  close: 'M6 6l12 12M18 6L6 18',
  hidden:
    'M4 4l16 16M10.2 6.2A9 9 0 0 1 12 6c5.6 0 9 6 9 6a16 16 0 0 1-2.4 3M6.4 8A16 16 0 0 0 3 12s3.4 6 9 6a8.6 8.6 0 0 0 3.6-.8M9.9 9.9a3 3 0 0 0 4.2 4.2',
  share: 'M12 15V3.5M7.5 8L12 3.5 16.5 8M5 12v8h14v-8',
  undo: 'M8 5L4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11h-4',
  bookmark: 'M6 3h12v18l-6-4.5L6 21z',
  steps: 'M10 6h10M10 12h10M10 18h10M4.5 5l1.5-1v5M4 11.5h2.5L4 14.5h2.5M4 17h2.5v3H4',
  place: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 7a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5z',
  clock: 'M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17zM12 7.5V12l3 2',
  warning: 'M12 4L2.8 19.5h18.4zM12 10v4.5M12 17h.01',
  tip: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V15h7v-1.1A6 6 0 0 0 12 3z',
  chevron: 'M9 6l6 6-6 6',
  controls:
    'M7 8h10a4 4 0 0 1 4 4v1a3 3 0 0 1-5.4 1.8L14 13h-4l-1.6 1.8A3 3 0 0 1 3 13v-1a4 4 0 0 1 4-4zM7.5 10v4M5.5 12h4M15.5 11h.01M17.5 13h.01',
  gameSettings: 'M4 7h10M18 7h2M16 5v4M4 17h4M12 17h8M10 15v4',
  cheats: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  vehicles: 'M4 16v-4l2-5h12l2 5v4zM4 12h16M6 16v2h2v-2M16 16v2h2v-2M7.5 14h.01M16.5 14h.01',
  endings: 'M5 21V4h11l-2 4 2 4H5',
  trophies: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3M12 13v4M8 20h8M10 17h4',
  safehouse: 'M4 11l8-7 8 7M6 9.5V20h12V9.5M10 20v-5h4v5',
  garage: 'M3 10l9-6 9 6v10H3zM7 20v-7h10v7M7 16h10',
  sources: 'M6 3h8l5 5v13H6zM14 3v5h5M9 13h7M9 17h7',
  patches: 'M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4',
  activity: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16zM12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z',
  collectible: 'M7 4h10l4 6-9 10-9-10zM3 10h18',
  landmark: 'M12 3l8 5H4zM6 11v6M12 11v6M18 11v6M4 20h16',
  shop: 'M5 8h14l-1 12H6zM9 8V7a3 3 0 0 1 6 0v1',
  stash: 'M4 10l2-5h12l2 5v9H4zM4 10h16M12 10v4',
  about: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM12 11v6M12 7.5h.01',
} as const;

export type IconName = keyof typeof ICON_PATHS;

// The plate colours, one data-tone row each in the colour table of kit.css.
export type IconTileTone = 'blue' | 'green' | 'violet' | 'orange' | 'red' | 'teal' | 'gray';

// The plate colour belongs to the icon, as in Telegram's own settings, so the same section looks the same everywhere.
export const ICON_TILE_TONES = {
  controls: 'violet',
  gameSettings: 'gray',
  cheats: 'red',
  vehicles: 'blue',
  endings: 'red',
  trophies: 'orange',
  safehouse: 'green',
  garage: 'teal',
  sources: 'blue',
  patches: 'teal',
  about: 'gray',
} as const satisfies Partial<Record<IconName, IconTileTone>>;

export type TileIconName = keyof typeof ICON_TILE_TONES;
