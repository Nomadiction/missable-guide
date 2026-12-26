import { describe, expect, it } from 'vitest';

import { buildGuide, MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { CHAPTER_TWO } from '../../../test/fixtures/settingsFixture';
import { pickById } from '../../../test/pickById';
import { selectProgressCollections } from './selectProgressCollections';

const collections = selectProgressCollections(MAIN_FILE, CHAPTER_TWO);
const findCards = () => collections.categories.find(({ category }) => category.id === 'cards');

describe('selectProgressCollections', () => {
  it('lists the shown categories and keeps a later one apart without its name', () => {
    expect(collections.categories.map(({ category }) => category.id)).toEqual(['cards', 'flamingos']);
    expect(collections.lockedCategories.map((category) => category.id)).toEqual(['murals']);
  });

  it('gives a category all its sets and marks the later ones closed', () => {
    expect(findCards()?.sets.map((set) => set.id)).toEqual(['cards-red', 'cards-blue', 'cards-gold']);
    expect([...collections.closedSetIds]).toEqual(['cards-gold']);
  });

  it('counts the map points of a category through its sets', () => {
    expect(findCards()?.pointCount).toBe(1);
    // One point is no route.
    expect(findCards()?.hasRoute).toBe(false);
  });

  it('gives a category the guides that cover one of its facts, less those a spoiler hides', () => {
    const others = MAIN_FILE.collectibles.filter(({ id }) => id !== 'cards');
    const data = {
      ...MAIN_FILE,
      collectibles: [{ ...pickById(MAIN_FILE.collectibles, 'cards'), facts: ['cards-count'] }, ...others],
      guides: [
        buildGuide({ id: 'plain' }),
        buildGuide({ id: 'of-cards', covers: { facts: ['ch2-gone', 'cards-count'], missions: [] } }),
        buildGuide({ id: 'later', covers: { facts: ['cards-count'], missions: [] }, chapter_min: 3 }),
      ],
    };
    const { categories } = selectProgressCollections(data, CHAPTER_TWO);
    expect(categories.map(({ guides }) => guides.map(({ id }) => id))).toEqual([['of-cards'], []]);
  });

  it('opens a later category and set once the spoiler mode shows everything', () => {
    const everything = selectProgressCollections(MAIN_FILE, { ...CHAPTER_TWO, spoilerMode: 'all' });
    expect(everything.lockedCategories).toEqual([]);
    expect(everything.closedSetIds.size).toBe(0);
  });
});
