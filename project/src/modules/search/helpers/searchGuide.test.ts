import { describe, expect, it } from 'vitest';

import { MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { CHAPTER_TWO } from '../../../test/fixtures/settingsFixture';
import { STRINGS } from '../../../libs/i18n/constants/strings';
import { searchGuide } from './searchGuide';

const readIds = (records: { id: string }[]) => records.map((record) => record.id);

describe('searchGuide', () => {
  it('finds facts and topics by text, ignoring case and the letter ё', () => {
    const results = searchGuide('ДЕНЬГИ', MAIN_FILE, CHAPTER_TWO, STRINGS.ru);
    expect(results.topics.map((topic) => topic.id)).toEqual(['money-ch2', 'postgame-money']);
    const withYo = {
      ...MAIN_FILE,
      facts: MAIN_FILE.facts.slice(0, 1).map((fact) => ({ ...fact, text: 'Её квартира' })),
    };
    expect(searchGuide('ее КВАРТ', withYo, CHAPTER_TWO, STRINGS.ru).facts).toHaveLength(1);
    expect(searchGuide('команд', MAIN_FILE, CHAPTER_TWO, STRINGS.ru).facts.map((fact) => fact.id)).toEqual([
      'heist-cut',
    ]);
  });

  it('ignores spaces around the query', () => {
    expect(searchGuide('  деньги  ', MAIN_FILE, CHAPTER_TWO, STRINGS.ru).topics).toHaveLength(2);
  });

  it('does not list a topic that spoilers hide', () => {
    expect(
      searchGuide('финал', MAIN_FILE, { ...CHAPTER_TWO, chapter: 'done', spoilerMode: 'all' }, STRINGS.ru).topics,
    ).toEqual([]);
  });

  it('does not search what spoilers hide', () => {
    expect(searchGuide('поворот', MAIN_FILE, CHAPTER_TWO, STRINGS.ru).facts).toEqual([]);
    expect(searchGuide('судьба', MAIN_FILE, { ...CHAPTER_TWO, spoilerMode: 'all' }, STRINGS.ru).facts).toEqual([]);
    expect(searchGuide('поворот', MAIN_FILE, { ...CHAPTER_TWO, chapter: 3 }, STRINGS.ru).facts).toHaveLength(1);
  });

  it('waits for two letters', () => {
    expect(Object.values(searchGuide(' к ', MAIN_FILE, CHAPTER_TWO, STRINGS.ru)).flat()).toEqual([]);
  });

  it('finds missions by title or giver, but not one that tells an ending', () => {
    const results = searchGuide('кирк', MAIN_FILE, { ...CHAPTER_TWO, spoilerMode: 'all' }, STRINGS.ru);
    expect(readIds(results.missions)).toEqual(['side-job']);
    // The tip that says how Kirk dies rests on an ending, so it is not found either.
    expect(readIds(results.tips)).toEqual([]);
    expect(readIds(searchGuide('фиксирован', MAIN_FILE, CHAPTER_TWO, STRINGS.ru).facts)).toEqual(['heist-cut']);
    const byGiverOnly = {
      ...MAIN_FILE,
      missions: MAIN_FILE.missions.map((mission) => ({ ...mission, title: 'Работа' })),
    };
    expect(readIds(searchGuide('кирк', byGiverOnly, CHAPTER_TWO, STRINGS.ru).missions)).toEqual(['side-job']);
  });

  it('finds places, points by their title or hint, collections and tips, each under its own spoiler level', () => {
    expect(readIds(searchGuide('county', MAIN_FILE, CHAPTER_TWO, STRINGS.ru).places)).toEqual(['east', 'west']);
    expect(readIds(searchGuide('isle', MAIN_FILE, CHAPTER_TWO, STRINGS.ru).places)).toEqual([]);
    expect(readIds(searchGuide('машин', MAIN_FILE, CHAPTER_TWO, STRINGS.ru).points)).toEqual(['dock-car']);
    const byHintOnly = {
      ...MAIN_FILE,
      locations: MAIN_FILE.locations.map((location) => ({ ...location, landmark_hint: `У маяка, ${location.id}` })),
    };
    const foundByHint = readIds(searchGuide('маяк', byHintOnly, CHAPTER_TWO, STRINGS.ru).points);
    expect(foundByHint).toContain('dock-car');
    expect(foundByHint).not.toContain('late-car');
    expect(readIds(searchGuide('набор', MAIN_FILE, CHAPTER_TWO, STRINGS.ru).collections)).toEqual([
      'cards-red',
      'cards-blue',
    ]);
    expect(readIds(searchGuide('фрес', MAIN_FILE, CHAPTER_TWO, STRINGS.ru).collections)).toEqual([]);
    expect(readIds(searchGuide('runner', MAIN_FILE, CHAPTER_TWO, STRINGS.ru).vehicles)).toEqual(['dock-runner']);
    expect(readIds(searchGuide('вертол', MAIN_FILE, CHAPTER_TWO, STRINGS.ru).vehicles)).toEqual([]);
    expect(readIds(searchGuide('мотоцикл', MAIN_FILE, CHAPTER_TWO, STRINGS.ru).vehicles)).toEqual(['club-bike']);
    expect(readIds(searchGuide('совет номер', MAIN_FILE, CHAPTER_TWO, STRINGS.ru).tips)).toHaveLength(7);
    expect(readIds(searchGuide('совет номер', MAIN_FILE, { ...CHAPTER_TWO, chapter: 1 }, STRINGS.ru).tips)).toEqual([]);
  });
});
