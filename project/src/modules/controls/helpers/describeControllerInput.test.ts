import { describe, expect, it } from 'vitest';

import { STRINGS } from '../../../libs/i18n/constants/strings';
import { describeControllerInput } from './describeControllerInput';

describe('describeControllerInput', () => {
  it('says how to press in words a screen reader reads out', () => {
    expect(describeControllerInput({ mode: 'press', buttons: ['up'] }, STRINGS.ru)).toBe('вверх на крестовине');
    expect(describeControllerInput({ mode: 'hold', buttons: ['L2'] }, STRINGS.ru)).toBe('удерживать L2');
    expect(describeControllerInput({ mode: 'hold', buttons: ['up'] }, STRINGS.ru)).toBe(
      'удерживать вверх на крестовине',
    );
    expect(describeControllerInput({ mode: 'double', buttons: ['triangle'] }, STRINGS.en)).toBe('triangle twice');
    expect(describeControllerInput({ mode: 'press', buttons: ['L3', 'R3'] }, STRINGS.ru)).toBe('L3 и R3 вместе');
  });
});
