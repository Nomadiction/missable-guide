import { describe, expect, it } from 'vitest';

import type { Vehicle } from '../../../libs/bundle/bundleTypes';
import { STRINGS } from '../../../libs/i18n/constants/strings';
import { MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { describeVehicle } from './describeVehicle';

const chaptersById = new Map(MAIN_FILE.chapters.map((chapter) => [chapter.id, chapter]));
const findVehicle = (id: string) => MAIN_FILE.vehicles.find((vehicle) => vehicle.id === id) as Vehicle;
const readVehicleLines = (vehicle: Vehicle) =>
  describeVehicle(vehicle, chaptersById, STRINGS.ru).map((line) => `${line.term}: ${String(line.value)}`);

describe('describeVehicle', () => {
  it('names the kind, the price of registration and any edition', () => {
    expect(readVehicleLines(findVehicle('dock-runner'))).toEqual([
      'Вид: Машина',
      'Регистрация: $5\u00a0000',
      'Издание: Любое',
    ]);
  });

  it('names the chapters and the edition, and says when the sources give no price', () => {
    expect(readVehicleLines(findVehicle('club-bike'))).toEqual([
      'Вид: Мотоцикл',
      'Когда доступна: с главы 2 до конца главы 2',
      'Регистрация: Можно, цену источники не называют',
      'Издание: Только Ultimate Edition',
    ]);
  });

  it('says plainly when a vehicle cannot be registered or costs nothing, and leaves out what it cannot name', () => {
    const base = findVehicle('dock-runner');
    expect(readVehicleLines({ ...base, registrable: false })).toContain('Регистрация: Нельзя');
    expect(readVehicleLines({ ...base, registration_price: 0 })).toContain('Регистрация: Бесплатно');
    expect(readVehicleLines({ ...base, type: 'hovercraft', edition: 'collector' })).toEqual([
      'Регистрация: $5\u00a0000',
    ]);
  });
});
