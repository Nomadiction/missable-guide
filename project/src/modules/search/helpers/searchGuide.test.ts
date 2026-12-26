import { describe, expect, it } from 'vitest';

import type { MainFile } from '../../../libs/bundle/bundleTypes';
import { STRINGS } from '../../../libs/i18n/constants/strings';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { buildGuide, MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { CHAPTER_TWO } from '../../../test/fixtures/settingsFixture';
import { buildSearchIndex } from './buildSearchIndex';
import { searchGuide } from './searchGuide';

const readIds = (records: { id: string }[]) => records.map((record) => record.id);

const answerIn = (data: MainFile, query: string, settings: AppSettings = CHAPTER_TWO) =>
  searchGuide(query, buildSearchIndex(data, settings, STRINGS.ru));
const searchIn = (data: MainFile, query: string, settings?: AppSettings) => answerIn(data, query, settings).results;
const writeFacts = (...texts: string[]): MainFile => ({
  ...MAIN_FILE,
  topics: [],
  tips: [],
  facts: MAIN_FILE.facts.slice(0, texts.length).map((fact, position) => ({
    ...fact,
    id: `fact-${position + 1}`,
    spoiler: 1,
    chapter_min: 1,
    text: texts[position] ?? '',
    variants: [],
  })),
});
const findFactIds = (data: MainFile, query: string) => readIds(searchIn(data, query).facts);

describe('searchGuide', () => {
  it('finds facts and topics by text, ignoring case and the letter ё', () => {
    const results = searchIn(MAIN_FILE, 'ДЕНЬГИ');
    expect(results.topics.map((topic) => topic.id)).toEqual(['postgame-money', 'money-ch2']);
    const withYo = {
      ...MAIN_FILE,
      facts: MAIN_FILE.facts.slice(0, 1).map((fact) => ({ ...fact, text: 'Её квартира' })),
    };
    expect(searchIn(withYo, 'ее КВАРТ').facts).toHaveLength(1);
    expect(searchIn(MAIN_FILE, 'команд').facts.map((fact) => fact.id)).toEqual(['heist-cut']);
  });

  it('ignores spaces around the query', () => {
    expect(searchIn(MAIN_FILE, '  деньги  ').topics).toHaveLength(2);
  });

  it('does not list a topic that spoilers hide', () => {
    expect(searchIn(MAIN_FILE, 'финал', { ...CHAPTER_TWO, chapter: 'done', spoilerMode: 'all' }).topics).toEqual([]);
  });

  it('does not search what spoilers hide', () => {
    expect(searchIn(MAIN_FILE, 'поворот').facts).toEqual([]);
    expect(searchIn(MAIN_FILE, 'судьба', { ...CHAPTER_TWO, spoilerMode: 'all' }).facts).toEqual([]);
    expect(searchIn(MAIN_FILE, 'поворот', { ...CHAPTER_TWO, chapter: 3 }).facts).toHaveLength(1);
  });

  it('finds a guide by a word of a step, but not one that spoilers hide', () => {
    const guides = [buildGuide(), buildGuide({ id: 'ending', spoiler: 3 }), buildGuide({ id: 'late', chapter_min: 3 })];
    expect(readIds(searchIn({ ...MAIN_FILE, guides }, 'шкаф').guides)).toEqual(['grab-shotgun']);
  });

  it('waits for two letters', () => {
    expect(Object.values(searchIn(MAIN_FILE, ' к ')).flat()).toEqual([]);
  });

  it('finds missions by title or giver, but not one that tells an ending', () => {
    const results = searchIn(MAIN_FILE, 'кирк', { ...CHAPTER_TWO, spoilerMode: 'all' });
    expect(readIds(results.missions)).toEqual(['side-job']);
    // The tip that says how Kirk dies rests on an ending, so it is not found either.
    expect(readIds(results.tips)).toEqual([]);
    expect(readIds(searchIn(MAIN_FILE, 'фиксирован').facts)).toEqual(['heist-cut']);
    const byGiverOnly = {
      ...MAIN_FILE,
      missions: MAIN_FILE.missions.map((mission) => ({ ...mission, title: 'Работа' })),
    };
    expect(readIds(searchIn(byGiverOnly, 'кирк').missions)).toEqual(['side-job']);
  });

  it('finds places, points by their title or hint, collections and tips, each under its own spoiler level', () => {
    expect(readIds(searchIn(MAIN_FILE, 'county').places)).toEqual(['east', 'west']);
    expect(readIds(searchIn(MAIN_FILE, 'isle').places)).toEqual([]);
    expect(readIds(searchIn(MAIN_FILE, 'машин').points)).toEqual(['dock-car']);
    const byHintOnly = {
      ...MAIN_FILE,
      locations: MAIN_FILE.locations.map((location) => ({ ...location, landmark_hint: `У маяка, ${location.id}` })),
    };
    const foundByHint = readIds(searchIn(byHintOnly, 'маяк').points);
    expect(foundByHint).toContain('dock-car');
    expect(foundByHint).not.toContain('late-car');
    expect(readIds(searchIn(MAIN_FILE, 'набор').collections)).toEqual(['cards-red', 'cards-blue']);
    expect(readIds(searchIn(MAIN_FILE, 'фрес').collections)).toEqual([]);
    expect(readIds(searchIn(MAIN_FILE, 'runner').vehicles)).toEqual(['dock-runner']);
    expect(readIds(searchIn(MAIN_FILE, 'вертол').vehicles)).toEqual([]);
    expect(readIds(searchIn(MAIN_FILE, 'мотоцикл').vehicles)).toEqual(['club-bike']);
    expect(readIds(searchIn(MAIN_FILE, 'совет номер').tips)).toHaveLength(7);
    expect(readIds(searchIn(MAIN_FILE, 'номер', { ...CHAPTER_TWO, chapter: 1 }).tips)).toEqual([]);
  });

  it('finds a word in another case or number', () => {
    const data = writeFacts('Машины стоят у дока.', 'Зверь спит.');
    expect(findFactIds(data, 'машиной')).toEqual(['fact-1']);
  });

  it('finds a mistyped word and says that the match is not exact', () => {
    const data = writeFacts('Места медитации.', 'Зверь спит.');
    expect(findFactIds(data, 'мидитация')).toEqual(['fact-1']);
    expect(answerIn(data, 'мидитация').isExact).toBe(false);
    expect(answerIn(data, 'медитация').isExact).toBe(true);
  });

  it('does not guess at a word the guide knows', () => {
    const data = writeFacts('Миссия у дока.', 'Миссис Хейл дома.');
    expect(findFactIds(data, 'миссия')).toEqual(['fact-1']);
  });

  it('finds a thing by another name and by its name in the other language', () => {
    const data = writeFacts('Машина у дока.', 'Welcome to Vice City.');
    expect(findFactIds(data, 'тачка')).toEqual(['fact-1']);
    expect(findFactIds(data, 'вайс сити')).toEqual(['fact-2']);
  });

  it('finds a name typed in Russian letters, and a mistyped one as a guess', () => {
    const data = writeFacts('Sultan стоит у дока.', 'Зверь спит.');
    expect(findFactIds(data, 'султан')).toEqual(['fact-1']);
    expect(answerIn(data, 'султан').isExact).toBe(true);
    expect(findFactIds(data, 'сулитан')).toEqual(['fact-1']);
    expect(answerIn(data, 'сулитан').isExact).toBe(false);
  });

  it('finds a weapon by its English kind', () => {
    expect(findFactIds(writeFacts('Дробовик лежит на кровати.'), 'shotgun')).toEqual(['fact-1']);
  });

  it('looks for the words of a question in any order and leaves out the empty ones', () => {
    const data = writeFacts('Парашют можно купить у дока.', 'Где стоит лодка.', 'Купить гараж.');
    expect(findFactIds(data, 'где купить парашют')).toEqual(['fact-1']);
    // A kept "где" would be a word no found fact holds, and the match would be called a guess.
    expect(answerIn(data, 'где купить парашют').isExact).toBe(true);
  });

  it('puts the records with the most asked words first when none holds them all', () => {
    const data = writeFacts('Красный гараж.', 'Красный парашют у дока.');
    expect(findFactIds(data, 'красный парашют дельфин')).toEqual(['fact-2', 'fact-1']);
    expect(answerIn(data, 'красный парашют дельфин').isExact).toBe(false);
  });

  it('adds partial answers after a few full ones, and none after enough of them', () => {
    const few = writeFacts('Розыск растёт.', 'Розыск не снять кодом.');
    expect(findFactIds(few, 'как снять розыск')).toEqual(['fact-2', 'fact-1']);
    expect(answerIn(few, 'как снять розыск').isExact).toBe(true);
    const full = ['один', 'два', 'три', 'четыре', 'пять'].map((word) => `Снять розыск, путь ${word}.`);
    expect(findFactIds(writeFacts(...full, 'Розыск растёт.'), 'снять розыск')).toHaveLength(5);
  });

  it('finds a place by its spoken Russian name and leaves out words that only hold the same letters', () => {
    const data = writeFacts('Спортзал открыт ночью.', 'Port Gellhorn стоит у моря.');
    expect(findFactIds(data, 'порт')).toEqual(['fact-2']);
  });

  it('reads "where to find" as a question about the thing', () => {
    const data = writeFacts('Оружие лежит у дока.', 'Найти зверя легко.');
    expect(findFactIds(data, 'где найти оружие')).toEqual(['fact-1']);
  });

  it('puts the word itself before its synonym, and the shorter of two equal facts first', () => {
    const data = writeFacts('Розыск растёт.', 'Полиция ездит по дорогам округа.', 'Полиция рядом.');
    expect(findFactIds(data, 'полиция')).toEqual(['fact-3', 'fact-2', 'fact-1']);
  });

  it('puts another name of the thing before a longer word that only starts the same', () => {
    const data = writeFacts('Автосохранение включено.', 'Машина у дока.');
    expect(findFactIds(data, 'авто')).toEqual(['fact-2', 'fact-1']);
  });

  it('puts the rarer of two asked words first', () => {
    const data = writeFacts('Гараж у дока.', 'Гараж у моста.', 'Гараж у маяка.', 'Дельфин плавает у пирса.');
    expect(findFactIds(data, 'гараж дельфин')[0]).toBe('fact-4');
  });
});
