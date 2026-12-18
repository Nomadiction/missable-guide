import { BundleRequestError } from './BundleRequestError';
import { BUNDLE_FOLDER } from './constants/bundleFolder';

// One bundle file by name, under the app's base address. A failed answer throws with its status, so a retry can
// tell a deploy (404) from a dropped connection.
export async function requestBundleFile(
  name: string,
  signal: AbortSignal,
  cache: RequestCache = 'default',
): Promise<Response> {
  const url = `${import.meta.env.BASE_URL}${BUNDLE_FOLDER}${name}`;
  const response = await fetch(url, { signal, cache });
  if (!response.ok) {
    throw new BundleRequestError(url, response.status);
  }
  return response;
}
