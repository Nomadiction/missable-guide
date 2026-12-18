// The only roots a query key may start from. Invalidation uses these and nothing else.
const BUNDLE_ROOT = ['bundle'] as const;

export const QUERY_KEYS = {
  manifest: () => [...BUNDLE_ROOT, 'manifest'] as const,
  mainFile: (fileName: string) => [...BUNDLE_ROOT, 'main', fileName] as const,
  sources: (fileName: string) => [...BUNDLE_ROOT, 'sources', fileName] as const,
  map: (fileName: string) => [...BUNDLE_ROOT, 'map', fileName] as const,
};
