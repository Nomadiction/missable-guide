import type { SavedMarks } from './savedMarks';

// The first letters say whose code it is and how it is packed, so a later format can live beside this one.
const PACKED_PREFIX = 'GP1.';
const PLAIN_PREFIX = 'GP0.';
const COMPRESSION = 'deflate-raw';
// More text than every mark of the app takes, so a pasted book is refused before it is unpacked.
const MAX_CODE_LENGTH = 40_000;
const MAX_TEXT_LENGTH = 200_000;

// Why a pasted text gave no marks: it is not a whole code, or this engine cannot unpack one.
export type MarksCodeProblem = 'not-a-code' | 'cannot-unpack';

// All marks as one line of text to paste on another account. Old engines cannot compress, so theirs is longer.
export async function encodeMarks(marks: SavedMarks): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(marks));
  const packer = makeStream(() => new CompressionStream(COMPRESSION));
  return packer ? PACKED_PREFIX + toBase64Url(await pipe(bytes, packer)) : PLAIN_PREFIX + toBase64Url(bytes);
}

// The marks of a pasted code, or what is wrong with it.
export async function decodeMarks(code: string): Promise<SavedMarks | MarksCodeProblem> {
  const text = findCode(code);
  const prefix = [PACKED_PREFIX, PLAIN_PREFIX].find((candidate) => text?.startsWith(candidate));
  if (!text || !prefix || text.length > MAX_CODE_LENGTH) {
    return 'not-a-code';
  }
  const unpacker = prefix === PACKED_PREFIX ? makeStream(() => new DecompressionStream(COMPRESSION)) : null;
  if (prefix === PACKED_PREFIX && !unpacker) {
    return 'cannot-unpack';
  }
  try {
    const bytes = fromBase64Url(text.slice(prefix.length));
    const unpacked = unpacker ? await pipe(bytes, unpacker, MAX_TEXT_LENGTH) : bytes;
    return parseMarks(JSON.parse(new TextDecoder().decode(unpacked))) ?? 'not-a-code';
  } catch {
    return 'not-a-code';
  }
}

// The code alone out of what was pasted: a copied message may bring words before it, and a messenger may break the
// long line.
function findCode(pasted: string): string | null {
  const start = [PACKED_PREFIX, PLAIN_PREFIX].map((prefix) => pasted.indexOf(prefix)).find((index) => index >= 0);
  return start === undefined ? null : pasted.slice(start).replace(/\s+/g, '');
}

// Null on an engine without the stream, or with one that does not know this format yet.
function makeStream<T>(create: () => T): T | null {
  try {
    return create();
  } catch {
    return null;
  }
}

async function pipe(
  bytes: Uint8Array<ArrayBuffer>,
  stream: CompressionStream | DecompressionStream,
  maxLength = Number.POSITIVE_INFINITY,
): Promise<Uint8Array<ArrayBuffer>> {
  const writer = stream.writable.getWriter();
  // A broken code fails both ends, and the reading one reports it.
  writer.write(bytes).catch(() => undefined);
  writer.close().catch(() => undefined);
  const reader = stream.readable.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  for (let next = await reader.read(); !next.done; next = await reader.read()) {
    chunks.push(next.value);
    length += next.value.length;
    if (length > maxLength) {
      // A short code can unpack into gigabytes.
      await reader.cancel();
      throw new RangeError('The code holds more than the app can store.');
    }
  }
  const joined = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    joined.set(chunk, offset);
    offset += chunk.length;
  }
  return joined;
}

function toBase64Url(bytes: Uint8Array): string {
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (char) => char.charCodeAt(0));
}

function parseMarks(value: unknown): SavedMarks | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }
  const { counts, missions, facts, locations, steps } = value as Record<string, unknown>;
  const isWhole = isNumbers(counts) && isIds(missions) && isIds(facts) && isIds(locations) && isNumbers(steps);
  return isWhole ? { counts, missions, facts, locations, steps } : null;
}

function isIds(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((id) => typeof id === 'string');
}

function isNumbers(value: unknown): value is Record<string, number> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.values(value).every((number) => Number.isInteger(number) && number >= 0)
  );
}
