import { QUESTION_WORDS } from './constants/searchWords';
import { splitWords } from './splitWords';

const DIGITS_ONLY = /^\p{N}+$/u;

// "где купить парашют" asks for two of its three words, while a query of question words alone keeps them all.
export function readQueryWords(query: string): string[] {
  const typed = [...new Set(splitWords(query))];
  const meaningful = typed.filter((word) => !QUESTION_WORDS.has(word) && (word.length > 1 || DIGITS_ONLY.test(word)));
  return meaningful.length > 0 ? meaningful : typed.filter((word) => word.length > 1);
}
