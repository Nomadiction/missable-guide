import type { AppSettings } from './settingsTypes';

// The answers of two devices that both changed them since `base`: each answer picked here stays, the others are as the
// other device left them. Answers another device deleted stay deleted unless one was picked here since.
export function joinSettings(
  base: AppSettings | null,
  own: AppSettings | null,
  other: AppSettings | null,
): AppSettings | null {
  if (!own) {
    return other;
  }
  const picked = Object.entries(own).filter(([name, answer]) => answer !== base?.[name as keyof AppSettings]);
  if (!other) {
    return picked.length > 0 ? own : null;
  }
  return { ...other, ...Object.fromEntries(picked) };
}
