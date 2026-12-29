import { cpSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const sourceRoot = fileURLToPath(new URL('../', import.meta.url));
const gameFile = process.env.GAME_FILE;
const gameId = process.env.GAME_ID;
const gameTitle = process.env.GAME_TITLE;

if (!gameFile || basename(gameFile) !== gameFile || !gameFile.endsWith('.html')) {
  throw new Error('GAME_FILE must be a root-level HTML file');
}
if (!/^[a-z0-9-]+$/.test(gameId ?? '') || !gameTitle) {
  throw new Error('A valid GAME_ID and GAME_TITLE are required');
}

const assetsRoot = resolve(sourceRoot, 'android/app/src/main/assets/site');
rmSync(assetsRoot, { recursive: true, force: true });
mkdirSync(assetsRoot, { recursive: true });
cpSync(resolve(sourceRoot, gameFile), resolve(assetsRoot, 'index.html'));

for (const entry of readdirSync(sourceRoot, { withFileTypes: true })) {
  const name = entry.name;
  if (name === '.git' || name === '.github' || name === 'android' || name === 'supabase' || name.endsWith('.html') || name.endsWith('.7z') || name.startsWith('.')) continue;
  const sourcePath = resolve(sourceRoot, name);
  if (entry.isDirectory() && name !== 'assets') continue;
  cpSync(sourcePath, resolve(assetsRoot, name), { recursive: true });
}
