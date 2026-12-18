// The hash router numbers its entries in history.state.idx. An app opened straight on an inner address has none
// behind it, so a back step would do nothing inside Telegram and leave the app in a browser.
export function hasHistoryBehind(state: unknown = window.history.state): boolean {
  const index = (state as { idx?: unknown } | null)?.idx;
  return typeof index === 'number' && index > 0;
}
