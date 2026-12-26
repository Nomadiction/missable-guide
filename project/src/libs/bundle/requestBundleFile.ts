import { BundleRequestError } from './BundleRequestError';
import { BUNDLE_FOLDER } from './constants/bundleFolder';

// How long the server may take to begin its answer. A silent connection then becomes an error with a retry button,
// while a file that has begun to arrive may take as long as a weak network needs.
const ANSWER_TIMEOUT_MS = 15_000;

// One bundle file by name, under the app's base address. A failed answer throws with its status, so a retry can
// tell a deploy (404) from a dropped connection.
export async function requestBundleFile(
  name: string,
  signal: AbortSignal,
  cache: RequestCache = 'default',
): Promise<Response> {
  const url = `${import.meta.env.BASE_URL}${BUNDLE_FOLDER}${name}`;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const silence = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`No answer for ${url}`)), ANSWER_TIMEOUT_MS);
  });
  try {
    const response = await Promise.race([fetch(url, { signal, cache }), silence]);
    if (!response.ok) {
      throw new BundleRequestError(url, response.status);
    }
    return response;
  } finally {
    clearTimeout(timer);
  }
}
