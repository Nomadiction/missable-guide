import type { BundleLanguage } from '../bundle/bundleTypes';
import { useSettings } from '../settings/useSettings';
import { detectLanguage } from './detectLanguage';

// The chosen language, or before the first answer the one Telegram or the browser suggests.
export function useLanguage(): BundleLanguage {
  const { settings } = useSettings();
  return settings?.language ?? detectLanguage();
}
