import { describe, expect, it } from 'vitest';

import { CONTROLLER_BUTTONS } from './constants/controllerInput';
import { isControllerButton } from './isControllerButton';

describe('isControllerButton', () => {
  it('knows every value of this build and nothing else', () => {
    expect(CONTROLLER_BUTTONS.every(isControllerButton)).toBe(true);
    expect(isControllerButton('paddle')).toBe(false);
  });
});
