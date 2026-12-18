import { requestBundleFile } from './requestBundleFile';

export async function fetchBundleFile<T>(
  name: string,
  signal: AbortSignal,
  cache: RequestCache = 'default',
): Promise<T> {
  const response = await requestBundleFile(name, signal, cache);
  return (await response.json()) as T;
}
