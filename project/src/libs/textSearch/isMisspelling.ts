// Letters a typed word needs before one typo, or two, is forgiven: a shorter word would turn into another real word.
const MIN_LENGTH_FOR_ONE_TYPO = 4;
const MIN_LENGTH_FOR_TWO_TYPOS = 8;
const HAS_DIGIT = /\p{N}/u;

// Whether the typed word differs from the word of the guide by a slip of the finger or two.
export function isMisspelling(typed: string, word: string): boolean {
  const allowed = countAllowedTypos(typed);
  if (allowed === 0 || Math.abs(typed.length - word.length) > allowed) {
    return false;
  }
  return isWithinTypos(typed, word, allowed);
}

// A number one digit away is another number.
function countAllowedTypos(typed: string): number {
  if (typed.length < MIN_LENGTH_FOR_ONE_TYPO || HAS_DIGIT.test(typed)) {
    return 0;
  }
  return typed.length < MIN_LENGTH_FOR_TWO_TYPOS ? 1 : 2;
}

// Optimal string alignment: a changed, missing or extra letter and a swapped pair count as one typo each. Stops at the
// first row past the limit, since an unknown word is held against every word of the guide on each key press.
function isWithinTypos(typed: string, word: string, allowed: number): boolean {
  let beforePrevious: number[] = [];
  let previous = Array.from({ length: word.length + 1 }, (_, column) => column);
  for (let row = 1; row <= typed.length; row += 1) {
    const current = [row];
    for (let column = 1; column <= word.length; column += 1) {
      const isSame = typed[row - 1] === word[column - 1];
      const isSwapped = typed[row - 1] === word[column - 2] && typed[row - 2] === word[column - 1];
      const typos = [
        (previous[column] ?? 0) + 1,
        (current[column - 1] ?? 0) + 1,
        (previous[column - 1] ?? 0) + (isSame ? 0 : 1),
      ];
      if (isSwapped) {
        typos.push((beforePrevious[column - 2] ?? 0) + 1);
      }
      current.push(Math.min(...typos));
    }
    if (Math.min(...current) > allowed) {
      return false;
    }
    beforePrevious = previous;
    previous = current;
  }
  return (previous[word.length] ?? 0) <= allowed;
}
