import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { CountField } from './CountField';

function renderField(value: number) {
  const onChange = vi.fn();
  render(
    <CountField
      label="Found"
      value={value}
      max={24}
      addOneLabel="to found"
      rangeHint="From 0 to 24"
      onChange={onChange}
    />,
  );
  return {
    onChange,
    input: screen.getByLabelText('Found'),
    addOne: screen.getByRole('button', { name: '+1 to found' }),
  };
}

// A tap on a button does not take the focus from the field in Safari, so nothing has saved the typed number yet.
it('adds one to the number just typed, and does not send the typed one over it afterwards', () => {
  const { onChange, input, addOne } = renderField(3);
  fireEvent.change(input, { target: { value: '5' } });
  fireEvent.click(addOne);
  fireEvent.blur(input);
  expect(onChange.mock.calls).toEqual([[6]]);
});

it('adds one to the stored number when the typed one is out of range, and drops the typed one', () => {
  const { onChange, input, addOne } = renderField(3);
  fireEvent.change(input, { target: { value: '500' } });
  fireEvent.click(addOne);
  expect(onChange.mock.calls).toEqual([[4]]);
  expect(input).toHaveValue(3);
  expect(screen.queryByRole('alert')).toBeNull();
});

it('takes no more than there is: a typed last number turns the button off', () => {
  const { input, addOne } = renderField(3);
  fireEvent.change(input, { target: { value: '24' } });
  expect(addOne).toBeDisabled();
});
