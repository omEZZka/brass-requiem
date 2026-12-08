
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf('--' + name);
  return i >= 0 ? args[i + 1] : def;
};
const flag = (name) => args.includes('--' + name);

const query = opt('query', '');
const out = opt('out', '');
const wait = Number(opt('wait', '4000'));
const readyExpr = opt('ready', 'window.__ready === true');
const evalExpr = opt('eval', '');
const scriptFile = opt('script', '');
const mobile = flag('mobile');
const [vw, vh] = opt('size', mobile ? '844x390' : '1280x720').split('x').map(Number);
const cols = Number(opt('cols', '96'));
const rows = Number(opt('rows', '30'));
const quiet = flag('quiet');
const dir = path.resolve(opt('dir', path.join(root, 'www')));

async function loadPlaywright() {
  const candidates = ['playwright-core', '/root/tools/pw/node_modules/playwright-core/index.mjs', '/tmp/opencode/pw/node_modules/playwright-core/index.mjs'];
  for (const c of candidates) {
    try {
      return await import(c.startsWith('/') ? pathToFileURL(c).href : c);
    } catch {

    }
  }
  throw new Error('playwright-core не найден (npm i playwright-core либо путь /tmp/opencode/pw)');
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
};

function startServer() {
  return new Promise((resolve) => {
    const srv = http.createServer(async (req, res) => {
      try {
        let p = decodeURIComponent(req.url.split('?')[0]);
        if (p.endsWith('/')) p += 'index.html';
        const file = path.join(dir, path.normalize(p).replace(/^(\.\.[/\\])+/, ''));
        if (!file.startsWith(dir)) throw new Error('forbidden');
        const data = await readFile(file);
        res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
        res.end(data);
      } catch {
        res.writeHead(404);
        res.end('not found');
      }
    });
    srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}

function decodePNG(buf) {
  let pos = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    pos += 12 + len;
  }
  const bpp = colorType === 6 ? 4 : colorType === 2 ? 3 : colorType === 0 ? 1 : colorType === 4 ? 2 : 0;
  if (!bpp || bitDepth !== 8) throw new Error(`PNG не поддержан (type=${colorType}, depth=${bitDepth})`);
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * bpp;
  const out = Buffer.alloc(width * height * 4);
  const prev = Buffer.alloc(stride);
  const cur = Buffer.alloc(stride);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? cur[i - bpp] : 0;
      const b = prev[i];
      const c = i >= bpp ? prev[i - bpp] : 0;
      let v = line[i];
      if (f === 1) v += a;
      else if (f === 2) v += b;
      else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      cur[i] = v & 255;
    }
    for (let x = 0; x < width; x++) {
      const o = (y * width + x) * 4;
      out[o] = cur[x * bpp];
      out[o + 1] = cur[x * bpp + 1];
      out[o + 2] = cur[x * bpp + 2];
      out[o + 3] = bpp === 4 ? cur[x * bpp + 3] : 255;
    }
    cur.copy(prev);
  }
  return { width, height, data: out };
}

const RAMP = ' .:-=+*#%@';

function analyze(img) {
  const { width, height, data } = img;
  let sum = 0;
  let dark = 0;
  let bright = 0;
  let sat = 0;
  const n = width * height;
  for (let i = 0; i < n; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    sum += l;
    if (l < 12) dark++;
    if (l > 215) bright++;
    sat += (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
  }
  const lines = [];
  for (let ry = 0; ry < rows; ry++) {
    let line = '';
    for (let cx = 0; cx < cols; cx++) {
      const x0 = Math.floor((cx * width) / cols);
      const x1 = Math.max(x0 + 1, Math.floor(((cx + 1) * width) / cols));
      const y0 = Math.floor((ry * height) / rows);
      const y1 = Math.max(y0 + 1, Math.floor(((ry + 1) * height) / rows));
      let l = 0;
      let c = 0;
      for (let y = y0; y < y1; y += 2) {
        for (let x = x0; x < x1; x += 2) {
          const o = (y * width + x) * 4;
          l += 0.2126 * data[o] + 0.7152 * data[o + 1] + 0.0722 * data[o + 2];
          c++;
        }
      }
      l /= Math.max(1, c);
      line += RAMP[Math.min(RAMP.length - 1, Math.floor((l / 256) * RAMP.length))];
    }
    lines.push(line);
  }
  const gc = 16;
  const gr = 9;
  const grid = [];
  for (let ry = 0; ry < gr; ry++) {
    const row = [];
    for (let cx = 0; cx < gc; cx++) {
      const x0 = Math.floor((cx * width) / gc);
      const x1 = Math.floor(((cx + 1) * width) / gc);
      const y0 = Math.floor((ry * height) / gr);
      const y1 = Math.floor(((ry + 1) * height) / gr);
      let r = 0;
      let g = 0;
      let b = 0;
      let c = 0;
      for (let y = y0; y < y1; y += 3) {
        for (let x = x0; x < x1; x += 3) {
          const o = (y * width + x) * 4;
          r += data[o];
          g += data[o + 1];
          b += data[o + 2];
          c++;
        }
      }
      c = Math.max(1, c);
      row.push(
        '#' +
          [r / c, g / c, b / c]
            .map((v) => Math.round(v).toString(16).padStart(2, '0'))
            .join(''),
      );
    }
    grid.push(row.join(' '));
  }
  return {
    meanLuma: +(sum / n).toFixed(1),
    darkPct: +((dark / n) * 100).toFixed(1),
    brightPct: +((bright / n) * 100).toFixed(2),
    saturation: +(sat / n).toFixed(3),
    ascii: lines,
    grid,
  };
}

const srv = await startServer();
const port = srv.address().port;
const { chromium } = await loadPlaywright();
const launchArgs = ['--no-sandbox', '--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'];
const launchTries = [
  {},
  { channel: 'chromium' },
  { executablePath: process.env.CHROME_BIN || '/root/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux-arm64/chrome-headless-shell' },
];
let browser = null;
let lastErr = null;
for (const t of launchTries) {
  try {
    browser = await chromium.launch({ args: launchArgs, ...t });
    break;
  } catch (e) {
    lastErr = e;
  }
}
if (!browser) throw lastErr;
const logs = [];
let exitCode = 0;
try {
  const ctx = await browser.newContext({
    viewport: { width: vw, height: vh },
    deviceScaleFactor: 1,
    hasTouch: mobile,
    isMobile: mobile,
  });
  const page = await ctx.newPage();
  page.on('console', (m) => logs.push(`[${m.type()}] ${m.text()}`));
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}\n${(e.stack || '').split('\n').slice(0, 6).join('\n')}`));
  page.on('requestfailed', (r) => logs.push(`[requestfailed] ${r.url()} ${r.failure()?.errorText}`));

  const url = `http://127.0.0.1:${port}/index.html${query ? '?' + query : ''}`;
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  let ready = false;
  try {
    await page.waitForFunction(readyExpr, null, { timeout: wait });
    ready = true;
  } catch {
    ready = false;
  }
  if (evalExpr) {
    const val = await page.evaluate(`(async () => { return (${evalExpr}); })()`);
    if (val !== undefined) console.log('EVAL:', typeof val === 'string' ? val : JSON.stringify(val));
  }
  if (scriptFile) {
    const mod = await import(pathToFileURL(path.resolve(scriptFile)).href);
    await mod.default(page, { shot: () => page.screenshot({ type: 'png' }), analyze, sleep: (ms) => page.waitForTimeout(ms) });
  }
  const png = await page.screenshot({ type: 'png' });
  if (out) {
    const { writeFile, mkdir } = await import('node:fs/promises');
    await mkdir(path.dirname(out), { recursive: true });
    await writeFile(out, png);
  }
  const img = decodePNG(png);
  const a = analyze(img);
  const perf = await page.evaluate('window.__game && window.__game.perf ? window.__game.perf() : null');
  console.log(`URL: ${url}`);
  console.log(`READY: ${ready}  SIZE: ${img.width}x${img.height}`);
  if (perf) console.log('PERF:', JSON.stringify(perf));
  console.log(
    `FRAME: luma=${a.meanLuma} dark%=${a.darkPct} bright%=${a.brightPct} sat=${a.saturation}`,
  );
  if (!quiet) {
    console.log('--- ASCII (яркость) ---');
    for (const l of a.ascii) console.log(l);
    console.log('--- ЦВЕТА 16x9 ---');
    for (const l of a.grid) console.log(l);
  }
} catch (e) {
  console.log('HARNESS ERROR:', e.message);
  exitCode = 2;
} finally {
  await browser.close();
  srv.close();
}
const shown = logs.filter((l) => !quiet || /error|warn|pageerror|requestfailed/i.test(l));
if (shown.length) {
  console.log(`--- КОНСОЛЬ (${shown.length}) ---`);
  for (const l of shown.slice(0, 60)) console.log(l);
}
if (logs.some((l) => /\[pageerror\]|\[error\]/.test(l))) exitCode = Math.max(exitCode, 1);
process.exit(exitCode);
