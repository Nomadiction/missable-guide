import type { KeyValueStorage } from '../storage/keyValueStorage';
import { CLOUD_VALUE_LIMIT } from '../telegram/constants/cloudStorage';
import { placeIds } from './placeIds';

export interface DoneMarkStore {
  read: (storage: KeyValueStorage) => Promise<string[]>;
  write: (storage: KeyValueStorage, ids: string[]) => Promise<void>;
}

// Room in a part for the comma and the number of parts the first one ends with.
const COUNT_ROOM = 4;

// Reads and writes one list of done ids under its key. Ids that do not fit one value go to further parts, and the first
// part then ends with their number: a list that fits stays the plain list the app has always stored.
export function createDoneMarkStore(key: string, maxParts = 1): DoneMarkStore {
  const capacity = maxParts === 1 ? CLOUD_VALUE_LIMIT : CLOUD_VALUE_LIMIT - COUNT_ROOM;
  const partNames = Array.from({ length: maxParts }, (_, index) => (index === 0 ? key : `${key}_${index + 1}`));
  // The parts each storage is known to hold.
  const knownParts = new WeakMap<KeyValueStorage, string[][]>();

  const clear = async (storage: KeyValueStorage) => {
    // A reset may follow a failed read, when the number of stored parts is not known.
    const count = knownParts.get(storage)?.length ?? maxParts;
    // The first part goes last: without its number the marks of the others would stay behind unseen.
    for (const name of partNames.slice(0, count).reverse()) {
      await storage.setItem(name, '[]');
    }
    knownParts.set(storage, [[]]);
  };

  return {
    read: async (storage) => {
      const first = parseItems(await storage.getItem(key));
      const count = first.find((item) => typeof item === 'number') ?? 1;
      const others = await Promise.all(partNames.slice(1, count).map((name) => storage.getItem(name)));
      const parts = [first, ...others.map(parseItems)].map((part) => part.filter((item) => typeof item === 'string'));
      knownParts.set(storage, parts);
      return [...new Set(parts.flat())];
    },
    write: async (storage, ids) => {
      if (ids.length === 0) {
        await clear(storage);
        return;
      }
      const stored = knownParts.get(storage) ?? [[]];
      const next = placeIds(stored, ids, capacity);
      if (next.length > maxParts) {
        throw new Error(`Too many marks for "${key}"`);
      }
      const current = next.map((_, index) => stored[index] ?? []);
      const savePart = async (index: number, part: string[]) => {
        const value = index === 0 && next.length > 1 ? [...part, next.length] : part;
        await storage.setItem(partNames[index] ?? key, JSON.stringify(value));
        current[index] = part;
        knownParts.set(storage, [...current]);
      };
      if (next.length > stored.length) {
        // The number of parts goes first and alone. If another device has added a part meanwhile, this save is refused
        // here, before it can write over that part.
        await savePart(0, current[0] ?? []);
      }
      const changed = next
        .map((part, index) => ({ part, index, added: part.filter((id) => !current[index]?.includes(id)).length }))
        .filter(({ part, index, added }) => added > 0 || part.length !== current[index]?.length);
      // Parts that gain an id go first, so an id moving to a new name is stored under it before the old one leaves.
      // Only two such ids that swap parts in one save are not covered.
      for (const { part, index } of changed.sort((one, other) => other.added - one.added)) {
        await savePart(index, part);
      }
    },
  };
}

// A record that cannot be read as a list is treated as none, so a broken value never blocks the screen.
function parseItems(stored: string | null): unknown[] {
  if (!stored) {
    return [];
  }
  try {
    const value: unknown = JSON.parse(stored);
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}
