// The settings record as the app stores it (src/libs/settings), for tests that start past the first questions.
export const SETTINGS_KEY = 'settings_v1';

export function buildStoredSettings(
  language: 'ru' | 'en',
  chapter: number | 'done',
  spoilerMode: 'my-chapter' | 'all',
  textSize?: 'large' | 'largest',
) {
  return JSON.stringify({ language, chapter, spoilerMode, textSize });
}
