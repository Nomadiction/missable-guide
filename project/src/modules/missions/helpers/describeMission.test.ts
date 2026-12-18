import { describe, expect, it } from 'vitest';

import type { Mission } from '../../../libs/bundle/bundleTypes';
import { STRINGS } from '../../../libs/i18n/constants/strings';
import { MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { CHAPTER_TWO } from '../../../test/fixtures/settingsFixture';
import { describeMission } from './describeMission';

const MISSIONS = new Map(MAIN_FILE.missions.map((mission) => [mission.id, mission]));

const describeById = (id: string, change: Partial<Mission> = {}) => {
  const mission = { ...(MISSIONS.get(id) as Mission), ...change };
  return describeMission(mission, MISSIONS, CHAPTER_TWO, STRINGS.ru).map(
    (line) => `${line.term}: ${line.parts.map((part) => part.text).join('')}`,
  );
};

describe('describeMission', () => {
  it('names the type, who gives it, what comes first and the mission that closes it', () => {
    expect(describeById('side-job')).toEqual([
      'Тип: Strangers & Freaks',
      'Кто даёт: Кирк',
      // A prerequisite from a later chapter keeps its place without its name.
      'Сначала пройти: Первое дело, Сюжетная миссия',
      'Пропадает: С началом миссии Конец второй главы',
    ]);
  });

  it('says plainly what the sources say about missing it', () => {
    expect(describeById('opening')).toEqual(['Тип: Сюжетная', 'За кого играть: Джейсон', 'Пропадает: Нет']);
    expect(describeById('call-back').at(-1)).toBe('Пропадает: Через ограниченное время');
    expect(describeById('unknown-fate').at(-1)).toBe('Пропадает: Источники не говорят');
    expect(describeById('opening', { missable: true }).at(-1)).toBe('Пропадает: Да, источники не говорят, когда');
  });

  it('leaves out a type or hero this build cannot name', () => {
    expect(describeById('opening', { type: 'side-gig', playable: 'niko' })).toEqual(['Пропадает: Нет']);
  });

  it('links a mission the player may open and leaves a closed one as text', () => {
    const lines = describeMission(MISSIONS.get('side-job') as Mission, MISSIONS, CHAPTER_TWO, STRINGS.ru);
    expect(lines[2]?.parts).toEqual([
      { text: 'Первое дело', missionId: 'opening' },
      { text: ', ' },
      { text: 'Сюжетная миссия' },
    ]);
    expect(lines.at(-1)?.parts).toEqual([
      { text: 'С началом миссии ' },
      { text: 'Конец второй главы', missionId: 'finale-2' },
    ]);
  });

  it('links an ending mission under its neutral name, since its screen opens by a tap', () => {
    const mission = { ...(MISSIONS.get('call-back') as Mission), prerequisites: ['last-stand'] };
    expect(describeMission(mission, MISSIONS, CHAPTER_TWO, STRINGS.ru)[1]?.parts).toEqual([
      { text: 'Сюжетная миссия', missionId: 'last-stand' },
    ]);
  });

  it('says in English that the mission is gone once the closing one starts, not after it', () => {
    const lines = describeMission(MISSIONS.get('side-job') as Mission, MISSIONS, CHAPTER_TWO, STRINGS.en);
    expect(
      lines
        .at(-1)
        ?.parts.map((part) => part.text)
        .join(''),
    ).toBe('When the mission starts Конец второй главы');
  });
});
