import { readdirSync } from 'node:fs';

import js from '@eslint/js';
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript';
import importX from 'eslint-plugin-import-x';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const FEATURES = readdirSync(new URL('./src/modules', import.meta.url), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

// One-way street: libs know no feature, a feature knows no sibling, a layout knows no screen, app composes all.
const LAYER_ZONES = [
  {
    target: './src/libs',
    from: ['./src/modules', './src/layouts', './src/screens', './src/app'],
    message: 'Nothing under libs may import from modules, layouts, screens or app: the shared layer knows no feature.',
  },
  {
    target: './src/layouts',
    from: ['./src/modules', './src/screens', './src/app'],
    message: 'A layout knows only the shared layer; the screen that uses it passes the feature content in.',
  },
  {
    target: './src/modules',
    from: ['./src/layouts', './src/screens', './src/app'],
    message: 'A feature imports the shared layer and itself; screens compose features, never the other way round.',
  },
  {
    target: './src/screens',
    from: ['./src/app'],
    message: 'A screen does not import the app root; the root mounts screens by their address.',
  },
  ...FEATURES.map((feature) => ({
    target: `./src/modules/${feature}`,
    from: './src/modules',
    except: [`./${feature}`],
    message: `The ${feature} feature may not import another feature: move what both need to src/libs.`,
  })),
];

export default tseslint.config(
  { ignores: ['dist', 'dist-e2e', 'public/bundle', 'e2e/test-results', 'e2e/report', 'node_modules'] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    files: ['**/*.{ts,tsx,js,mjs}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    plugins: { 'import-x': importX, 'react-hooks': reactHooks },
    settings: { 'import-x/resolver-next': [createTypeScriptImportResolver()] },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'import-x/no-cycle': 'error',
      'import-x/no-restricted-paths': ['error', { zones: LAYER_ZONES }],
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@tma.js/*'],
              message:
                'The Telegram SDK is reached only through src/libs/telegram, so an SDK upgrade touches one folder.',
            },
            {
              group: ['leaflet', 'leaflet/*'],
              message: 'Leaflet is reached only through src/libs/tileMap, so the map library stays in one lazy chunk.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/libs/telegram/**', 'src/libs/tileMap/**'],
    rules: { 'no-restricted-imports': 'off' },
  },
  {
    // Tests may reach any layer: they cover a screen through the whole app, and the boundary is about product code.
    files: ['src/**/*.test.{ts,tsx}', 'src/test/**', 'e2e/**'],
    rules: { 'import-x/no-restricted-paths': 'off' },
  },
);
