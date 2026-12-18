import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Test globals stay off, so Testing Library cannot register its own cleanup. Unmount after every test by hand.
afterEach(() => {
  cleanup();
});
