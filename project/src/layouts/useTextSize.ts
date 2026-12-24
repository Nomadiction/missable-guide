import { useLayoutEffect } from 'react';

import { useSettings } from '../libs/settings/useSettings';

// Puts the chosen text size on the root, where every length of the app is measured from (tokens.css).
export function useTextSize(): void {
  const textSize = useSettings().settings?.textSize ?? 'normal';
  useLayoutEffect(() => {
    document.documentElement.dataset.textSize = textSize;
  }, [textSize]);
}
