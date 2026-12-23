const WORD = /[\p{L}\p{N}]+/gu;
// "$10,000" and "10 000" are one number, however the player types it.
const THOUSANDS_SEPARATOR = /(?<=\d)[ \u00a0\u202f,](?=\d{3}(?!\d))/g;

// Russian texts mix "ё" and "е" freely, and players type "е".
export function splitWords(text: string): string[] {
  return text.replace(THOUSANDS_SEPARATOR, '').toLowerCase().replaceAll('ё', 'е').match(WORD) ?? [];
}
