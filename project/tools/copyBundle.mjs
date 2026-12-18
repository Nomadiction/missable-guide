// Copies the data bundle built by scripts/build_bundle.py into public/, the only folder Vite serves as is.
import { cpSync, existsSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectDir = dirname(dirname(fileURLToPath(import.meta.url)));
const builtBundle = join(projectDir, '..', 'build', 'bundle');
const servedBundle = join(projectDir, 'public', 'bundle');

if (!existsSync(join(builtBundle, 'manifest.json'))) {
  console.error('No bundle in build/bundle/. Run "python scripts/build_bundle.py" from the repository root first.');
  process.exit(1);
}
rmSync(servedBundle, { recursive: true, force: true });
cpSync(builtBundle, servedBundle, { recursive: true });
console.log(`Bundle copied to ${servedBundle}`);
