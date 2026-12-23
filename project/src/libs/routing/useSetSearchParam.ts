import { useSearchParams } from 'react-router';

export interface SetSearchParamOptions {
  // Draws the screen with the new address before anything else happens.
  flushSync?: boolean;
}

// Sets a query parameter of the screen, or removes it for null, in place of the current history entry: a filter is
// a state of the screen, not a step the back button should walk through.
export function useSetSearchParam(): (name: string, value: string | null, options?: SetSearchParamOptions) => void {
  const [, setSearchParams] = useSearchParams();
  return (name, value, options) =>
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value === null) {
          next.delete(name);
        } else {
          next.set(name, value);
        }
        return next;
      },
      { ...options, replace: true },
    );
}
