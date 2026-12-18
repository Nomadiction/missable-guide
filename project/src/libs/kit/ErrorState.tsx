import { Button } from './Button';
import { Notice } from './Notice';

export interface ErrorStateProps {
  message: string;
  retryLabel: string;
  onRetry: () => void;
}

// What failed, in words, and a retry. A retried request that has no data yet shows its loading state instead.
export function ErrorState({ message, retryLabel, onRetry }: ErrorStateProps) {
  return (
    <Notice tone="danger">
      <p>{message}</p>
      <Button variant="secondary" onClick={onRetry}>
        {retryLabel}
      </Button>
    </Notice>
  );
}
