import { appendFileSync, readFileSync } from 'node:fs';
import { existsSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = readFileSync(new URL('../games.js', import.meta.url), 'utf8');
const sourceRoot = fileURLToPath(new URL('../', import.meta.url));
const gamePattern = /\{\s*id:\s*'([^']+)',\s*title:\s*'([^']+)'[\s\S]*?href:\s*'([^']+\.html)'[\s\S]*?\}/g;
const games = [];

for (const match of source.matchAll(gamePattern)) {
  const [, id, title, encodedFile] = match;
  const file = decodeURIComponent(encodedFile);
  if (!/^[a-z0-9-]+$/.test(id) || basename(file) !== file || !file.endsWith('.html')) {
    throw new Error(`Invalid Android game catalog entry: ${id}`);
  }
  if (!existsSync(resolve(sourceRoot, file))) {
    throw new Error(`Game file not found: ${file}`);
  }
  games.push({ id, title, file });
}

if (games.length === 0) throw new Error('No games were found in games.js');
if (new Set(games.map(({ id }) => id)).size !== games.length) throw new Error('Duplicate game IDs found');

const output = process.env.GITHUB_OUTPUT;
if (output) appendFileSync(output, `games=${JSON.stringify(games)}\n`);
else console.log(JSON.stringify(games, null, 2));
