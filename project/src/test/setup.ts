import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach } from 'vitest';

// Test globals stay off, so Testing Library cannot register its own cleanup. Unmount after every test by hand.
afterEach(() => {
  cleanup();
});

// With every worker busy on a slow drive, a screen test loading the bundle nears the default 1 s find limit.
configure({ asyncUtilTimeout: 5000 });
