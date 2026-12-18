import { retrieveLaunchParams } from '@tma.js/sdk-react';

// The startapp parameter of the link that opened the app, or null. A launch the SDK cannot parse has none.
export function readStartParam(): string | null {
  try {
    return retrieveLaunchParams().tgWebAppStartParam ?? null;
  } catch {
    return null;
  }
}
