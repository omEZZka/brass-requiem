// Сборка веб-бандла: src/main.js -> www/game.js (+ www/game.css, www/index.html, www/fonts/*)
import { build } from 'esbuild';
import { cp, mkdir, rm, readdir, copyFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const dev = process.argv.includes('--dev');
const out = path.join(root, 'www');

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

const t0 = Date.now();
await build({
  entryPoints: [path.join(root, 'src/main.js')],
  bundle: true,
  format: 'iife',
  target: ['es2020'],
  minify: !dev,
  sourcemap: dev ? 'inline' : false,
  outfile: path.join(out, 'game.js'),
  loader: { '.glsl': 'text' },
  define: {
    __DEV__: dev ? 'true' : 'false',
    __BUILD__: JSON.stringify(new Date().toISOString()),
  },
  logLevel: 'warning',
  legalComments: 'none',
});

await copyFile(path.join(root, 'src/index.html'), path.join(out, 'index.html'));

const fontsSrc = path.join(root, 'assets/fonts');
if (existsSync(fontsSrc)) {
  const files = await readdir(fontsSrc);
  if (files.length) {
    await mkdir(path.join(out, 'fonts'), { recursive: true });
    for (const f of files) await copyFile(path.join(fontsSrc, f), path.join(out, 'fonts', f));
  }
}

await writeFile(
  path.join(out, 'build.json'),
  JSON.stringify({ builtAt: new Date().toISOString(), dev }, null, 2),
);

console.log(`[build] www/ готов за ${Date.now() - t0} мс (${dev ? 'dev' : 'release'})`);
