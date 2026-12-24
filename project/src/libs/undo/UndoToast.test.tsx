import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { SettingsProvider } from '../settings/SettingsProvider';
import { createMemoryStorage } from '../../test/memoryStorage';
import { UndoProvider } from './UndoProvider';
import { UndoToast } from './UndoToast';
import { useUndo } from './useUndo';

const undoFirst = vi.fn();
const undoSecond = vi.fn();

function Marks() {
  const { offerUndo } = useUndo();
  return (
    <>
      <button type="button" onClick={() => offerUndo({ text: 'First marked', undo: undoFirst })}>
        first
      </button>
      <button type="button" onClick={() => offerUndo({ text: 'Second marked', undo: undoSecond })}>
        second
      </button>
    </>
  );
}

function press(name: string): void {
  const button = screen.getByRole('button', { name });
  button.focus();
  fireEvent.click(button);
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  render(
    <SettingsProvider storage={createMemoryStorage()}>
      <UndoProvider>
        <Marks />
        <UndoToast />
      </UndoProvider>
    </SettingsProvider>,
  );
});

afterEach(() => {
  vi.useRealTimers();
});

it('takes back the last change only, leaves, and gives the focus back to the control', () => {
  press('first');
  press('second');
  expect(screen.getByRole('status')).toHaveTextContent('Second marked');
  press('Undo');
  expect(undoFirst).not.toHaveBeenCalled();
  expect(undoSecond).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
  expect(screen.getByRole('button', { name: 'second' })).toHaveFocus();
});

it('leaves by itself after a few seconds, counted anew from a later change', () => {
  press('first');
  act(() => vi.advanceTimersByTime(4000));
  press('second');
  act(() => vi.advanceTimersByTime(4000));
  expect(screen.getByRole('status')).toHaveTextContent('Second marked');
  act(() => vi.advanceTimersByTime(2000));
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
});

it('waits while the keyboard is on it', () => {
  press('first');
  act(() => screen.getByRole('button', { name: 'Undo' }).focus());
  act(() => vi.advanceTimersByTime(20_000));
  expect(screen.getByRole('status')).toHaveTextContent('First marked');
  act(() => screen.getByRole('button', { name: 'first' }).focus());
  act(() => vi.advanceTimersByTime(6000));
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
});
