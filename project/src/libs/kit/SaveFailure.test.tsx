import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { SaveFailure } from './SaveFailure';

const TEXTS = { message: 'Не сохранено.', retryLabel: 'Повторить', savingLabel: 'Сохраняем', savedLabel: 'Сохранено' };

// A retry whose answer the test gives by hand.
function buildSlowRetry() {
  let answer = () => {};
  const onRetry = vi.fn(
    () =>
      new Promise<void>((resolve) => {
        answer = resolve;
      }),
  );
  return { onRetry, answer: () => act(async () => answer()) };
}

describe('SaveFailure', () => {
  it('shows that the retry is on its way, sends it once and keeps the focus on the button', async () => {
    const user = userEvent.setup();
    const { onRetry, answer } = buildSlowRetry();
    render(<SaveFailure isFailed {...TEXTS} onRetry={onRetry} />);
    await user.click(screen.getByRole('button', { name: 'Повторить' }));
    const waiting = screen.getByRole('button', { name: 'Сохраняем' });
    expect(waiting).toHaveAttribute('aria-disabled', 'true');
    await user.click(waiting);
    expect(onRetry).toHaveBeenCalledTimes(1);
    await answer();
    expect(screen.getByRole('button', { name: 'Повторить' })).toHaveFocus();
  });

  it('puts the words of the failure in anew after a retry that failed too, so they are read out again', async () => {
    const user = userEvent.setup();
    const { onRetry, answer } = buildSlowRetry();
    render(<SaveFailure isFailed {...TEXTS} onRetry={onRetry} />);
    const firstWords = screen.getByText('Не сохранено.');
    await user.click(screen.getByRole('button', { name: 'Повторить' }));
    await answer();
    expect(screen.getByText('Не сохранено.')).not.toBe(firstWords);
  });

  it('tells of the save once a retry worked, and says nothing before any retry', async () => {
    const user = userEvent.setup();
    const { onRetry, answer } = buildSlowRetry();
    const { rerender } = render(<SaveFailure isFailed={false} {...TEXTS} onRetry={onRetry} />);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    rerender(<SaveFailure isFailed {...TEXTS} onRetry={onRetry} />);
    await user.click(screen.getByRole('button', { name: 'Повторить' }));
    rerender(<SaveFailure isFailed={false} {...TEXTS} onRetry={onRetry} />);
    await answer();
    expect(screen.getByRole('status')).toHaveTextContent('Сохранено');
  });
});
