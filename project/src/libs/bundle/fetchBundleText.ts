import { requestBundleFile } from './requestBundleFile';

// A bundle file read as text, such as a map scheme in SVG.
export async function fetchBundleText(name: string, signal: AbortSignal): Promise<string> {
  const response = await requestBundleFile(name, signal);
  return response.text();
}
