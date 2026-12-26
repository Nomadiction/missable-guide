import type { KeyValueStorage } from '../storage/keyValueStorage';
import { CLOUD_VALUE_LIMIT } from '../telegram/constants/cloudStorage';
import { pickPartToSave } from './pickPartToSave';
import { placeEntries, type Entries } from './placeEntries';

export interface StoredPart {
  entries: Entries;
  // How many parts the record has. Only the first part tells, and only when there are more than one.
  partCount?: number | undefined;
}

// How one part is written as JSON.
export interface PartFormat {
  // The part a parsed value stands for. Whatever is not an entry is left out.
  parse: (value: unknown) => StoredPart;
  build: (part: StoredPart) => unknown;
  // The number of an entry that two parts hold.
  join: (one: number, other: number) => number;
}

export interface PartStore {
  read: (storage: KeyValueStorage) => Promise<Entries>;
  write: (storage: KeyValueStorage, entries: Entries) => Promise<void>;
}

interface KnownParts {
  parts: Entries[];
  // Parts whose last save got no answer. It may have landed all the same, and a read is no proof against it, since a
  // slow cloud is answered for by the older copy on the device. Only an answered save makes a part certain again.
  unsure: Set<number>;
}

const NO_ENTRIES: Entries = new Map();

// Reads and writes one record under its key. Entries that do not fit one value go to further parts, and the first part
// then tells their number: a record that fits stays the plain value the app has always stored.
export function createPartStore(key: string, format: PartFormat, maxParts: number): PartStore {
  const partNames = Array.from({ length: maxParts }, (_, index) => (index === 0 ? key : `${key}_${index + 1}`));
  const knownParts = new WeakMap<KeyValueStorage, KnownParts>();
  const stringify = (part: StoredPart) => JSON.stringify(format.build(part));
  // Any part leaves room for the number of parts, since the first one takes it when a second is added.
  const checkFits = (entries: Entries) =>
    stringify(maxParts > 1 ? { entries, partCount: maxParts } : { entries }).length <= CLOUD_VALUE_LIMIT;

  // What the storage is known to hold. The saves below keep it up to date as each of them is answered.
  const openKnown = (storage: KeyValueStorage, parts: Entries[]): KnownParts => {
    const known = knownParts.get(storage) ?? { parts, unsure: new Set() };
    knownParts.set(storage, known);
    return known;
  };
  const savePart = async (storage: KeyValueStorage, known: KnownParts, index: number, part: StoredPart) => {
    known.unsure.add(index);
    await storage.setItem(partNames[index] ?? key, stringify(part));
    known.unsure.delete(index);
    known.parts[index] = part.entries;
  };

  const clear = async (storage: KeyValueStorage) => {
    // A reset may follow a failed read, when the number of stored parts is not known.
    const allParts = partNames.map(() => NO_ENTRIES);
    const known = openKnown(storage, allParts);
    // The first part goes last: without its number the marks of the others would stay behind unseen.
    for (const index of [...known.parts.keys()].reverse()) {
      await savePart(storage, known, index, { entries: NO_ENTRIES });
    }
    // Set anew, since a read that ended during the reset may have put back what it found before.
    knownParts.set(storage, { parts: [NO_ENTRIES], unsure: known.unsure });
  };

  return {
    read: async (storage) => {
      const first = parsePart(await storage.getItem(key), format);
      const others = await Promise.all(
        partNames.slice(1, first.partCount ?? 1).map(async (name) => parsePart(await storage.getItem(name), format)),
      );
      const parts = [first, ...others].map(({ entries }) => entries);
      knownParts.set(storage, { parts, unsure: knownParts.get(storage)?.unsure ?? new Set() });
      return joinParts(parts, format.join);
    },
    write: async (storage, entries) => {
      if (entries.size === 0) {
        await clear(storage);
        return;
      }
      const known = openKnown(storage, [NO_ENTRIES]);
      const next = placeEntries(known.parts, entries, checkFits);
      if (next.length > maxParts) {
        throw new Error(`Too many marks for "${key}"`);
      }
      const save = (index: number, part: Entries) =>
        savePart(storage, known, index, {
          entries: part,
          partCount: index === 0 && next.length > 1 ? next.length : undefined,
        });
      if (next.length > known.parts.length) {
        // The number of parts goes first and alone. If another device has added a part meanwhile, this save is refused
        // here, before it can write over that part.
        await save(0, known.parts[0] ?? NO_ENTRIES);
        known.parts = next.map((_, index) => known.parts[index] ?? NO_ENTRIES);
      }
      const waiting = new Set(next.keys());
      while (waiting.size > 0) {
        const index = pickPartToSave(known.parts, next, waiting);
        waiting.delete(index);
        const part = next[index] ?? NO_ENTRIES;
        if (known.unsure.has(index) || !checkSame(known.parts[index] ?? NO_ENTRIES, part)) {
          await save(index, part);
        }
      }
    },
  };
}

// A value that cannot be read is treated as none, so a broken one never blocks the screen.
function parsePart(stored: string | null, format: PartFormat): StoredPart {
  if (!stored) {
    return { entries: NO_ENTRIES };
  }
  try {
    return format.parse(JSON.parse(stored));
  } catch {
    return { entries: NO_ENTRIES };
  }
}

// An app closed while an entry moved leaves it in two parts, and an app that knows one value may add it to the first.
function joinParts(parts: Entries[], join: PartFormat['join']): Entries {
  const joined = new Map<string, number>();
  for (const [id, number] of parts.flatMap((part) => [...part])) {
    const other = joined.get(id);
    joined.set(id, other === undefined ? number : join(other, number));
  }
  return joined;
}

function checkSame(one: Entries, other: Entries): boolean {
  return one.size === other.size && [...one].every(([id, number]) => other.get(id) === number);
}
