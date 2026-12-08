
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { register } from 'node:module';
import { installMockDOM } from './mockdom.mjs';

register('./cssloader.mjs', import.meta.url);

installMockDOM();

const file = process.argv[2];
if (!file) {
  console.error('usage: node tools/smoke.mjs <test.mjs>');
  process.exit(2);
}
const abs = path.resolve(file);
let code = 0;
try {
  const mod = await import(pathToFileURL(abs).href + `?t=${Date.now()}`);
  const fn = typeof mod.default === 'function' ? mod.default : mod.run;
  if (typeof fn === 'function') await fn(process.argv.slice(3));
  console.log(`SMOKE OK: ${path.basename(abs)}`);
} catch (e) {
  console.error(`SMOKE FAIL: ${path.basename(abs)}`);
  console.error(e && e.stack ? e.stack : e);
  code = 1;
}
process.exit(code);
