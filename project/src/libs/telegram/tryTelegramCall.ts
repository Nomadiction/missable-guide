// A part of the client the SDK cannot reach (outside Telegram, or an older client) leaves the app with the browser's
// behaviour for that part only; each caller says what that behaviour is.
export function tryTelegramCall(call: () => void): void {
  try {
    call();
  } catch {
    // Nothing to do: the caller's comment names what the player gets instead.
  }
}
