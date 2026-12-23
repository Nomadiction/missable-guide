import type { HundredRow } from './selectHundredRows';

// Sums of shares such as 29/100 land a hair below the whole percent they stand for, and the floor would drop it.
const FLOAT_ERROR = 1e-9;

// Every row weighs the same, however many items it has. Any counted item shows at least 1%.
export function calcHundredPercent(rows: HundredRow[]): number {
  if (rows.every(({ have }) => have === 0)) {
    return 0;
  }
  const shares = rows.map(({ have, target }) => have / target);
  const average = shares.reduce((sum, share) => sum + share, 0) / rows.length;
  return Math.max(1, Math.floor(100 * average + FLOAT_ERROR));
}
