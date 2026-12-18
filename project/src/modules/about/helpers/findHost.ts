// The site of a source address without "www.", the way a player names a site.
export function findHost(url: string): string {
  return new URL(url).hostname.replace(/^www\./, '');
}
