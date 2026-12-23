const MIN_STEM_LENGTH = 3;

// Case, number and gender endings, longest first so that "машинами" loses all of "ами", "трофеев" all of "еев".
const WORD_ENDINGS = [
  ...['иями', 'еями', 'ями', 'ами', 'ого', 'его', 'ому', 'ему', 'ыми', 'ими', 'иях', 'иям', 'ией', 'ием'],
  ...['еев', 'еем', 'еям', 'еях', 'ея', 'ею', 'еи'],
  ...['ая', 'яя', 'ое', 'ее', 'ые', 'ие', 'ый', 'ий', 'ой', 'ей', 'ую', 'юю', 'ом', 'ем', 'ам', 'ям', 'ах', 'ях'],
  ...['ов', 'ев', 'ия', 'ию', 'ии', 'а', 'я', 'о', 'е', 'ы', 'и', 'у', 'ю', 'ь', 'й', 's'],
];

// With "и" cut off as an ending, "копия" and "копы" would share the stem "коп".
const SOFT_ENDINGS: ReadonlySet<string> = new Set(['иями', 'иях', 'иям', 'ией', 'ием', 'ия', 'ию', 'ии', 'ий']);
const MIN_STEM_BEFORE_SOFT_ENDING = 4;

// Place names Russian does not decline. Cut like a noun, "моро" would become "море" and "ленто" would become "лента".
const UNDECLINED_NAMES: ReadonlySet<string> = new Set(['моро', 'ленто', 'балсеро']);

const ENGLISH_PLURAL_Y = /(?<=[a-z]{3})ies$/;
const ENGLISH_PLURAL_AFTER_HISS = /(?<=(?:ch|sh|ss|x))es$/;

// Brings the forms of one word to the same start, so that "машину" finds "машина" and "trophies" finds "trophy".
export function cutWordEnding(word: string): string {
  if (UNDECLINED_NAMES.has(word)) {
    return word;
  }
  if (ENGLISH_PLURAL_Y.test(word)) {
    return word.replace(ENGLISH_PLURAL_Y, 'y');
  }
  if (ENGLISH_PLURAL_AFTER_HISS.test(word)) {
    return word.replace(ENGLISH_PLURAL_AFTER_HISS, '');
  }
  const ending = WORD_ENDINGS.find((end) => word.endsWith(end) && word.length - end.length >= readMinStem(end));
  return ending ? word.slice(0, -ending.length) : word;
}

function readMinStem(ending: string): number {
  return SOFT_ENDINGS.has(ending) ? MIN_STEM_BEFORE_SOFT_ENDING : MIN_STEM_LENGTH;
}
