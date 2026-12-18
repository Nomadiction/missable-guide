import { useEffect } from 'react';

import { useLanguage } from './useLanguage';

// Screen readers pick their pronunciation from the page language, so it follows the interface language.
export function useDocumentLanguage(): void {
  const language = useLanguage();
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
}
