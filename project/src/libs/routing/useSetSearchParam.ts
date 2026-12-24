import { useSearchParams } from 'react-router';

export interface SetSearchParamOptions {
  // Draws the screen with the new address before anything else happens.
  flushSync?: boolean;
}

// Sets a query parameter of the screen, or removes it for null, in place of the current history entry, so the back
// button does not walk through every filter.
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
      // The screen stays the same, so it stays where the player scrolled it.
      { ...options, replace: true, preventScrollReset: true },
    );
}
