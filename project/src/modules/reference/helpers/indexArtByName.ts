// Files from import.meta.glob keyed by their name without folder and extension, so the folder lives in one place.
export function indexArtByName(files: Readonly<Record<string, string>>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(files).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, path.lastIndexOf('.')), url]),
  );
}
