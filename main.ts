import { cp, mkdir, realpath, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const output = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');
await mkdir(output, { recursive: true });
const destination = await realpath(output);
const source = await realpath(root);
function inside(parent: string, child: string) {
  const r = relative(parent, child);
  return r === '' || (!r.startsWith('..') && !isAbsolute(r));
}
for (const name of ['game', 'screenshots']) {
  const src = await realpath(resolve(source, name));
  const dest = resolve(destination, name);
  let actual = dest;
  try { actual = await realpath(dest); } catch {}
  if (inside(src, destination) || inside(actual, src) || inside(src, actual) || destination === source) {
    throw new Error('Refusing to overwrite source directories');
  }
}
for (const name of ['game', 'screenshots']) {
  const target = resolve(destination, name);
  await rm(target, { recursive: true, force: true });
  await cp(resolve(source, name), target, { recursive: true });
}
const dossier = await buildDossier(destination, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
await writeFile(resolve(destination, 'dossier.json'), typeof dossier === 'string' || dossier instanceof Uint8Array ? dossier : JSON.stringify(dossier, null, 2));
console.log(`EMBERFALL ISLE packaged at ${destination}`);
