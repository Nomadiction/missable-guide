import { describe, expect, it } from 'vitest';

import { parseControllerInput } from './parseControllerInput';

describe('parseControllerInput', () => {
  it('reads a press, a hold, a double press and buttons pressed together', () => {
    expect(parseControllerInput('cross')).toEqual({ mode: 'press', buttons: ['cross'] });
    expect(parseControllerInput('hold:L2')).toEqual({ mode: 'hold', buttons: ['L2'] });
    expect(parseControllerInput('double:triangle')).toEqual({ mode: 'double', buttons: ['triangle'] });
    expect(parseControllerInput('L3+R3')).toEqual({ mode: 'press', buttons: ['L3', 'R3'] });
  });

  it('gives up on a button or a mode this build cannot draw', () => {
    expect(parseControllerInput('paddle')).toBeNull();
    expect(parseControllerInput('tap:cross')).toBeNull();
    expect(parseControllerInput('L3+paddle')).toBeNull();
  });
});
