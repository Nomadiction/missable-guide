import type { BundleLanguage } from '../bundle/bundleTypes';
import { useSettings } from '../settings/useSettings';
import { detectLanguage } from './detectLanguage';

// The stored language, before that the one picked in the first-launch questions, and before any pick the one Telegram
// or the browser suggests.
export function useLanguage(): BundleLanguage {
  const { settings, draftLanguage } = useSettings();
  return settings?.language ?? draftLanguage ?? detectLanguage();
}
