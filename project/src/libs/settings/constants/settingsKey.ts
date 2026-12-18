// Telegram CloudStorage takes only letters, digits, "_" and "-" in a key, so the version is joined with "_".
// Bump the version whenever the stored shape changes, so an old record is dropped instead of misread.
export const SETTINGS_KEY = 'settings_v1';
