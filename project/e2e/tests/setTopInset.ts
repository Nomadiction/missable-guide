import type { Page } from '@playwright/test';

// Leaves the strip at the top that Telegram's own buttons take in its full screen.
export async function setTopInset(page: Page, height: number): Promise<void> {
  await page.addInitScript((inset) => {
    // The Telegram SDK writes this property on the root itself, so the test's value has to outrank it.
    const insets = new CSSStyleSheet();
    insets.replaceSync(`:root { --tg-viewport-content-safe-area-inset-top: ${inset}px !important; }`);
    document.adoptedStyleSheets = [insets];
  }, height);
}
