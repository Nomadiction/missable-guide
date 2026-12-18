// DualSense buttons the data names.
export const CONTROLLER_BUTTONS = [
  'cross',
  'circle',
  'square',
  'triangle',
  'up',
  'down',
  'left',
  'right',
  'L1',
  'L2',
  'L3',
  'R1',
  'R2',
  'R3',
  'touchpad',
  'options',
  'left_stick',
  'right_stick',
] as const;
export type ControllerButton = (typeof CONTROLLER_BUTTONS)[number];

// How a binding is pressed: the data writes "hold:L2" or "double:triangle", a plain press has no prefix.
export const PRESS_MODES = ['press', 'hold', 'double'] as const;
export type PressMode = (typeof PRESS_MODES)[number];

// Separators of the notation: "hold:L2" names how to press, "L3+R3" names buttons pressed together.
export const MODE_SEPARATOR = ':';
export const COMBO_SEPARATOR = '+';
