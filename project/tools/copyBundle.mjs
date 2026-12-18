// Copies the data bundle built by scripts/build_bundle.py and the map tiles fetched by scripts/fetch_map_tiles.py
// into public/, the only folder Vite serves as is.
import { cpSync, existsSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectDir = dirname(dirname(fileURLToPath(import.meta.url)));
const buildDir = join(projectDir, '..', 'build');
const publicDir = join(projectDir, 'public');

copyBuilt('bundle', 'manifest.json', 'python scripts/build_bundle.py');
copyBuilt('tiles', 'day/COMMIT', 'python scripts/fetch_map_tiles.py');

function copyBuilt(folder, markFile, command) {
  const built = join(buildDir, folder);
  const served = join(publicDir, folder);
  if (!existsSync(join(built, markFile))) {
    console.error(`No ${folder} in build/${folder}/. Run "${command}" from the repository root first.`);
    process.exit(1);
  }
  rmSync(served, { recursive: true, force: true });
  cpSync(built, served, { recursive: true });
  console.log(`${folder} copied to ${served}`);
}
