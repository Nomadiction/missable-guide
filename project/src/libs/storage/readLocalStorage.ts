// localStorage, or null where the webview blocks it: reading window.localStorage then throws a SecurityError.
export function readLocalStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
