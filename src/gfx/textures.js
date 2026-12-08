import * as THREE from 'three';
import { hash2, mulberry32, tileFbm, tileValueNoise, tileWorley, TAU } from '../core/mathutil.js';

const sat = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const sst = (a, b, v) => {
  let t = (v - a) / (b - a);
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return t * t * (3 - 2 * t);
};
const frac = (v) => v - Math.floor(v);
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const alloc = (n) => new Uint8ClampedArray(n * 4);
const put = (o, j, r, g, b) => {
  o[j] = r;
  o[j + 1] = g;
  o[j + 2] = b;
  o[j + 3] = 255;
};
const putOrm = (o, j, ao, rough, metal) => {
  o[j] = ao * 255;
  o[j + 1] = rough * 255;
  o[j + 2] = metal * 255;
  o[j + 3] = 255;
};

function vnoise(x, y, px, py, seed) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const sx = xf * xf * (3 - 2 * xf);
  const sy = yf * yf * (3 - 2 * yf);
  const x0 = ((xi % px) + px) % px;
  const x1 = (x0 + 1) % px;
  const y0 = ((yi % py) + py) % py;
  const y1 = (y0 + 1) % py;
  const a = hash2(x0, y0, seed);
  const b = hash2(x1, y0, seed);
  const c = hash2(x0, y1, seed);
  const d = hash2(x1, y1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function fieldFbm(N, period, octaves, seed) {
  const f = new Float32Array(N * N);
  const inv = 1 / N;
  for (let y = 0, i = 0; y < N; y++) {
    const v = (y + 0.5) * inv;
    for (let x = 0; x < N; x++, i++) f[i] = tileFbm((x + 0.5) * inv, v, period, octaves, seed);
  }
  return f;
}

function fieldValue(N, period, seed) {
  const f = new Float32Array(N * N);
  const inv = 1 / N;
  for (let y = 0, i = 0; y < N; y++) {
    const v = (y + 0.5) * inv;
    for (let x = 0; x < N; x++, i++) f[i] = tileValueNoise((x + 0.5) * inv, v, period, seed);
  }
  return f;
}

function fieldAniso(N, px, py, octaves, seed) {
  const f = new Float32Array(N * N);
  const inv = 1 / N;
  for (let y = 0, i = 0; y < N; y++) {
    const v = (y + 0.5) * inv;
    for (let x = 0; x < N; x++, i++) {
      const u = (x + 0.5) * inv;
      let amp = 1;
      let sum = 0;
      let norm = 0;
      let ax = px;
      let ay = py;
      for (let o = 0; o < octaves; o++) {
        sum += amp * vnoise(u * ax, v * ay, ax, ay, seed + o * 131);
        norm += amp;
        amp *= 0.5;
        ax *= 2;
        ay *= 2;
      }
      f[i] = sum / norm;
    }
  }
  return f;
}

function fieldWorley(N, cells, seed) {
  const n2 = N * N;
  const inv = 1 / N;
  const f1 = new Float32Array(n2);
  const f2 = new Float32Array(n2);
  const id = new Float32Array(n2);
  for (let y = 0, i = 0; y < N; y++) {
    const v = (y + 0.5) * inv;
    for (let x = 0; x < N; x++, i++) {
      const w = tileWorley((x + 0.5) * inv, v, cells, seed);
      f1[i] = w.f1;
      f2[i] = w.f2;
      id[i] = w.id;
    }
  }
  return { f1, f2, id };
}

function fieldScratch(N, count, seed) {
  const f = new Float32Array(N * N);
  const rnd = mulberry32(seed);
  for (let k = 0; k < count; k++) {
    let x = rnd() * N;
    let y = rnd() * N;
    let a = rnd() * TAU;
    const len = (0.04 + rnd() * rnd() * 0.3) * N;
    const val = 0.3 + rnd() * 0.7;
    const bend = (rnd() - 0.5) * 0.03;
    let dx = Math.cos(a);
    let dy = Math.sin(a);
    for (let s = 0; s < len; s++) {
      const xi = (((x % N) + N) % N) | 0;
      const yi = (((y % N) + N) % N) | 0;
      const i = yi * N + xi;
      if (f[i] < val) f[i] = val;
      const i2 = yi * N + ((xi + 1) % N);
      if (f[i2] < val * 0.45) f[i2] = val * 0.45;
      const i3 = ((yi + 1) % N) * N + xi;
      if (f[i3] < val * 0.45) f[i3] = val * 0.45;
      x += dx;
      y += dy;
      a += bend;
      dx = Math.cos(a);
      dy = Math.sin(a);
    }
  }
  return f;
}

const BUILDERS = {
  cloud: (N) => fieldFbm(N, 4, 4, 11),
  mottle: (N) => fieldFbm(N, 8, 3, 23),
  grain: (N) => fieldFbm(N, 32, 2, 37),
  micro: (N) => fieldValue(N, Math.max(8, N >> 2), 41),
  fiber: (N) => fieldAniso(N, Math.max(8, N >> 3), 3, 3, 53),
  scratch: (N) => fieldScratch(N, 110, 61),
  w8: (N) => fieldWorley(N, 8, 71),
  w20: (N) => fieldWorley(N, 20, 83),
};

export class Fields {
  constructor(size) {
    this.N = size;
    this.n2 = size * size;
    this.cache = new Map();
  }

  get(name) {
    let f = this.cache.get(name);
    if (!f) {
      const build = BUILDERS[name];
      if (!build) throw new Error(`неизвестное поле "${name}"`);
      f = build(this.N);
      this.cache.set(name, f);
    }
    return f;
  }

  free() {
    this.cache.clear();
  }
}

function metalP(F, P) {
  const n2 = F.n2;
  const cl = F.get('cloud');
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const sc = F.get('scratch');
  const w = F.get('w20');
  const h = new Float32Array(n2);
  const a = new Float32Array(n2);
  const dent = P.dent ?? 0.3;
  for (let i = 0; i < n2; i++) {
    const pit = sst(0.2, 0.04, w.f1[i]) * sst(0.4, 0.62, mo[i]);
    h[i] = cl[i] * dent - sc[i] * 0.3 + gr[i] * 0.05 - pit * 0.22;
    a[i] = sat((0.52 - cl[i]) * 2.4 + (mo[i] - 0.5) * 1.3 + pit * 0.6);
  }
  return { h, a };
}

function metalC(F, P, pat, alb, orm) {
  const n2 = F.n2;
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const sc = F.get('scratch');
  const c0 = hex(P.c0);
  const c1 = hex(P.c1);
  const c2 = hex(P.c2);
  const pa = P.patina;
  const rb = P.rough;
  const diel = P.diel ?? 0.6;
  const sb = P.bright ?? 0.35;
  const a = pat.a;
  for (let i = 0, j = 0; i < n2; i++, j += 4) {
    const t = sat(mo[i] * 0.75 + gr[i] * 0.5 - 0.12);
    const pm = a[i] * pa;
    const sm = sc[i] * sb;
    if (alb) {
      const k = 1 - pm;
      let r = (c0[0] + (c1[0] - c0[0]) * t) * k + c2[0] * pm;
      let g = (c0[1] + (c1[1] - c0[1]) * t) * k + c2[1] * pm;
      let b = (c0[2] + (c1[2] - c0[2]) * t) * k + c2[2] * pm;
      r += (c0[0] * 1.25 + 22 - r) * sm;
      g += (c0[1] * 1.25 + 20 - g) * sm;
      b += (c0[2] * 1.25 + 16 - b) * sm;
      put(alb, j, r, g, b);
    }
    if (orm) putOrm(orm, j, 1 - a[i] * 0.25, sat(rb + pm * 0.4 + (gr[i] - 0.5) * 0.14 + sc[i] * 0.12), sat(1 - pm * diel));
  }
}

function rustP(F, P) {
  const n2 = F.n2;
  const cl = F.get('cloud');
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const sc = F.get('scratch');
  const w = F.get('w20');
  const h = new Float32Array(n2);
  const a = new Float32Array(n2);
  const b = new Float32Array(n2);
  const lo = P.rustLo ?? 0.5;
  const hi = P.rustHi ?? 0.72;
  for (let i = 0; i < n2; i++) {
    const f1 = w.f1[i];
    const rust = sst(lo, hi, mo[i] * 0.5 + cl[i] * 0.45 + gr[i] * 0.3 + (1 - f1) * 0.25 - 0.2);
    const pit = sst(0.22, 0.05, f1) * (1 - rust * 0.6);
    h[i] = cl[i] * 0.1 + rust * (0.12 + gr[i] * 0.4 + (1 - f1) * 0.25) - pit * 0.3 - sc[i] * 0.3 * (1 - rust);
    a[i] = rust;
    b[i] = pit;
  }
  return { h, a, b };
}

function rustC(F, P, pat, alb, orm) {
  const n2 = F.n2;
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const sc = F.get('scratch');
  const c0 = hex(P.c0);
  const c1 = hex(P.c1);
  const c2 = hex(P.c2);
  const c3 = hex(P.c3);
  const rb = P.rough;
  const sb = P.bright ?? 0.3;
  const a = pat.a;
  const b = pat.b;
  for (let i = 0, j = 0; i < n2; i++, j += 4) {
    const t = sat(mo[i] * 0.8 + gr[i] * 0.4 - 0.1);
    const rt = sat(gr[i] * 1.3 - 0.2 + b[i] * 0.4);
    const rust = a[i];
    if (alb) {
      let r = c0[0] + (c1[0] - c0[0]) * t;
      let g = c0[1] + (c1[1] - c0[1]) * t;
      let bl = c0[2] + (c1[2] - c0[2]) * t;
      const rr = c2[0] + (c3[0] - c2[0]) * rt;
      const rg = c2[1] + (c3[1] - c2[1]) * rt;
      const rbl = c2[2] + (c3[2] - c2[2]) * rt;
      r += (rr - r) * rust;
      g += (rg - g) * rust;
      bl += (rbl - bl) * rust;
      const sm = sc[i] * sb * (1 - rust);
      r += (c0[0] * 1.3 + 14 - r) * sm;
      g += (c0[1] * 1.3 + 14 - g) * sm;
      bl += (c0[2] * 1.3 + 14 - bl) * sm;
      const dk = 1 - b[i] * 0.35;
      put(alb, j, r * dk, g * dk, bl * dk);
    }
    if (orm) {
      putOrm(orm, j, 1 - b[i] * 0.4 - rust * 0.1, sat(rb + rust * (0.92 - rb) + (gr[i] - 0.5) * 0.15 + sc[i] * 0.1), sat(1 - rust * 0.92));
    }
  }
}

function stoneP(F, P) {
  const N = F.N;
  const n2 = F.n2;
  const inv = 1 / N;
  const cl = F.get('cloud');
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const w8 = F.get('w8');
  const w20 = F.get('w20');
  const ck = P.crack ?? 0.6;
  const pt = P.pits ?? 0.4;
  const ln = P.lines ?? 0;
  const bump = P.bump ?? 1;
  const h = new Float32Array(n2);
  const a = new Float32Array(n2);
  const b = new Float32Array(n2);
  const row = new Float32Array(N);
  if (ln > 0) {
    for (let y = 0; y < N; y++) row[y] = 1 - sst(0, 0.02, Math.abs(frac((y + 0.5) * inv * ln) - 0.5));
  }
  for (let y = 0, i = 0; y < N; y++) {
    const line = row[y];
    for (let x = 0; x < N; x++, i++) {
      const e = w8.f2[i] - w8.f1[i];
      const crk = (1 - sst(0, 0.045, e)) * sst(0.48, 0.7, mo[i]) * ck;
      const pit = sst(0.2, 0.05, w20.f1[i]) * sst(0.4, 0.6, cl[i]) * pt;
      h[i] = (cl[i] * 0.4 + mo[i] * 0.3 + gr[i] * 0.08) * bump - crk * 0.45 - pit * 0.25 - line * 0.12;
      a[i] = sat(crk + pit * 0.7);
      b[i] = line;
    }
  }
  return { h, a, b };
}

function stoneC(F, P, pat, alb, orm) {
  const n2 = F.n2;
  const cl = F.get('cloud');
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const c0 = hex(P.c0);
  const c1 = hex(P.c1);
  const c2 = hex(P.c2);
  const rb = P.rough;
  const stain = P.stain ?? 0.5;
  const a = pat.a;
  const b = pat.b;
  for (let i = 0, j = 0; i < n2; i++, j += 4) {
    const t = sat(cl[i] * 0.55 + mo[i] * 0.55 - 0.08);
    const cv = a[i] * 0.85;
    const st = sst(0.55, 0.8, mo[i] * 0.6 + cl[i] * 0.5) * stain;
    if (alb) {
      const k = 1 - cv;
      const r = (c0[0] + (c1[0] - c0[0]) * t) * k + c2[0] * cv;
      const g = (c0[1] + (c1[1] - c0[1]) * t) * k + c2[1] * cv;
      const bl = (c0[2] + (c1[2] - c0[2]) * t) * k + c2[2] * cv;
      const dk = (1 - st * 0.35) * (1 - b[i] * 0.2) * (0.92 + gr[i] * 0.16);
      put(alb, j, r * dk, g * dk, bl * dk);
    }
    if (orm) putOrm(orm, j, 1 - a[i] * 0.45, sat(rb + a[i] * 0.1 + (gr[i] - 0.5) * 0.14), 0);
  }
}

function blocksP(F, P) {
  const N = F.N;
  const n2 = F.n2;
  const inv = 1 / N;
  const cl = F.get('cloud');
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const R = P.rows ?? 4;
  const C = P.cols ?? 3;
  const gap = P.gap ?? 0.012;
  const seed = P.seed ?? 1;
  const h = new Float32Array(n2);
  const a = new Float32Array(n2);
  const b = new Float32Array(n2);
  const c = new Float32Array(n2);
  for (let y = 0, i = 0; y < N; y++) {
    const tv = (y + 0.5) * inv * R + 0.5;
    const row = Math.floor(tv) % R;
    const fv = tv - Math.floor(tv);
    const off = hash2(row, 11, seed);
    const dv = Math.min(fv, 1 - fv) / R;
    for (let x = 0; x < N; x++, i++) {
      const cu = ((x + 0.5) * inv + off) * C + 0.5;
      const ci = Math.floor(cu);
      const fu = cu - ci;
      const col = ((ci % C) + C) % C;
      const e = Math.min(Math.min(fu, 1 - fu) / C, dv) + (gr[i] - 0.5) * 0.012;
      const mortar = 1 - sst(gap * 0.5, gap * 1.5, e);
      const bev = sst(0, gap * 3.5, e);
      const tone = hash2(col, row, seed + 5);
      h[i] = bev * (0.5 + tone * 0.12 + cl[i] * 0.22 + mo[i] * 0.1) + gr[i] * 0.05 - mortar * 0.25;
      a[i] = mortar;
      b[i] = tone;
      c[i] = bev;
    }
  }
  return { h, a, b, c };
}

function blocksC(F, P, pat, alb, orm) {
  const n2 = F.n2;
  const cl = F.get('cloud');
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const c0 = hex(P.c0);
  const c1 = hex(P.c1);
  const c2 = hex(P.c2);
  const rb = P.rough;
  const a = pat.a;
  const b = pat.b;
  const c = pat.c;
  for (let i = 0, j = 0; i < n2; i++, j += 4) {
    const t = sat(b[i] * 0.75 + (cl[i] - 0.5) * 0.7 + 0.1);
    const mt = a[i];
    const dirt = sst(0.5, 0.8, mo[i] * 0.6 + cl[i] * 0.45) * 0.3;
    if (alb) {
      const k = 1 - mt;
      const dk = (1 - dirt) * (0.9 + gr[i] * 0.2) * (0.75 + c[i] * 0.25);
      const r = (c0[0] + (c1[0] - c0[0]) * t) * k + c2[0] * mt;
      const g = (c0[1] + (c1[1] - c0[1]) * t) * k + c2[1] * mt;
      const bl = (c0[2] + (c1[2] - c0[2]) * t) * k + c2[2] * mt;
      put(alb, j, r * dk, g * dk, bl * dk);
    }
    if (orm) putOrm(orm, j, sat(1 - mt * 0.5 - (1 - c[i]) * 0.2), sat(rb + mt * 0.06 + (gr[i] - 0.5) * 0.16), 0);
  }
}

function brickP(F, P) {
  const N = F.N;
  const n2 = F.n2;
  const inv = 1 / N;
  const cl = F.get('cloud');
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const w20 = F.get('w20');
  const R = P.rows ?? 8;
  const C = P.cols ?? 4;
  const seed = P.seed ?? 3;
  const h = new Float32Array(n2);
  const a = new Float32Array(n2);
  const b = new Float32Array(n2);
  const c = new Float32Array(n2);
  for (let y = 0, i = 0; y < N; y++) {
    const tv = (y + 0.5) * inv * R + 0.5;
    const row = Math.floor(tv) % R;
    const fv = tv - Math.floor(tv);
    const dv = Math.min(fv, 1 - fv) / R;
    const shift = (row & 1) * 0.5 + 0.5;
    for (let x = 0; x < N; x++, i++) {
      const cu = ((x + 0.5) * inv) * C + shift;
      const ci = Math.floor(cu);
      const fu = cu - ci;
      const col = ((ci % C) + C) % C;
      const e = Math.min(Math.min(fu, 1 - fu) / C, dv) + (gr[i] - 0.5) * 0.008;
      const mortar = 1 - sst(0.005, 0.014, e);
      const bev = sst(0.004, 0.03, e);
      const tone = hash2(col, row, seed);
      const pit = sst(0.2, 0.05, w20.f1[i]) * 0.35;
      h[i] = bev * (0.5 + tone * 0.1 + mo[i] * 0.2 + cl[i] * 0.1 - pit * 0.25) + gr[i] * 0.05 - mortar * 0.22;
      a[i] = mortar;
      b[i] = tone;
      c[i] = bev;
    }
  }
  return { h, a, b, c };
}

function brickC(F, P, pat, alb, orm) {
  const n2 = F.n2;
  const cl = F.get('cloud');
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const c0 = hex(P.c0);
  const c1 = hex(P.c1);
  const c2 = hex(P.c2);
  const c3 = hex(P.c3);
  const rb = P.rough;
  const a = pat.a;
  const b = pat.b;
  const c = pat.c;
  for (let i = 0, j = 0; i < n2; i++, j += 4) {
    const t = sat(b[i] * 0.8 + (cl[i] - 0.5) * 0.5 + (gr[i] - 0.5) * 0.3);
    const mt = a[i];
    const soot = sst(0.5, 0.82, mo[i] * 0.65 + cl[i] * 0.45) * (P.soot ?? 0.45);
    if (alb) {
      const k = 1 - mt;
      let r = (c0[0] + (c1[0] - c0[0]) * t) * k + c2[0] * mt;
      let g = (c0[1] + (c1[1] - c0[1]) * t) * k + c2[1] * mt;
      let bl = (c0[2] + (c1[2] - c0[2]) * t) * k + c2[2] * mt;
      const dk = (1 - soot) * (0.88 + gr[i] * 0.24) * (0.8 + c[i] * 0.2);
      r += (c3[0] - r) * soot * 0.6;
      g += (c3[1] - g) * soot * 0.6;
      bl += (c3[2] - bl) * soot * 0.6;
      put(alb, j, r * dk, g * dk, bl * dk);
    }
    if (orm) putOrm(orm, j, sat(1 - mt * 0.45 - (1 - c[i]) * 0.15), sat(rb + mt * 0.08 + (gr[i] - 0.5) * 0.18), 0);
  }
}

function cobbleP(F, P) {
  const n2 = F.n2;
  const cl = F.get('cloud');
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const w = F.get('w8');
  const h = new Float32Array(n2);
  const a = new Float32Array(n2);
  const b = new Float32Array(n2);
  for (let i = 0; i < n2; i++) {
    const e = w.f2[i] - w.f1[i];
    const top = sst(0.03, 0.3, e);
    const dome = 1 - sat(w.f1[i] * 1.1);
    const gap = 1 - sst(0.02, 0.1, e);
    h[i] = top * (0.3 + dome * 0.45 + w.id[i] * 0.12) + gr[i] * 0.05 + mo[i] * 0.06;
    a[i] = gap;
    b[i] = w.id[i];
  }
  return { h, a, b };
}

function cobbleC(F, P, pat, alb, orm) {
  const n2 = F.n2;
  const cl = F.get('cloud');
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const c0 = hex(P.c0);
  const c1 = hex(P.c1);
  const c2 = hex(P.c2);
  const rb = P.rough;
  const a = pat.a;
  const b = pat.b;
  for (let i = 0, j = 0; i < n2; i++, j += 4) {
    const t = sat(b[i] * 0.85 + (cl[i] - 0.5) * 0.4);
    const gp = a[i];
    const dk = (0.88 + gr[i] * 0.24) * (1 - sst(0.55, 0.85, mo[i]) * 0.25);
    if (alb) {
      const k = 1 - gp;
      const r = (c0[0] + (c1[0] - c0[0]) * t) * k + c2[0] * gp;
      const g = (c0[1] + (c1[1] - c0[1]) * t) * k + c2[1] * gp;
      const bl = (c0[2] + (c1[2] - c0[2]) * t) * k + c2[2] * gp;
      put(alb, j, r * dk, g * dk, bl * dk);
    }
    if (orm) putOrm(orm, j, sat(1 - gp * 0.55), sat(rb + gp * 0.08 + (gr[i] - 0.5) * 0.16), 0);
  }
}

function marbleP(F, P) {
  const N = F.N;
  const n2 = F.n2;
  const inv = 1 / N;
  const cl = F.get('cloud');
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const h = new Float32Array(n2);
  const a = new Float32Array(n2);
  for (let y = 0, i = 0; y < N; y++) {
    const v = (y + 0.5) * inv;
    for (let x = 0; x < N; x++, i++) {
      const u = (x + 0.5) * inv;
      const wp = cl[i] * 2.4 + mo[i] * 0.7;
      const s1 = Math.sin(TAU * (2 * u + v) + wp * 5.5);
      const s2 = Math.sin(TAU * (u - 3 * v) + wp * 3.2 + 1.7);
      const vein = sat(Math.pow(1 - Math.abs(s1), 9) * 0.85 + Math.pow(1 - Math.abs(s2), 14) * 0.6);
      h[i] = cl[i] * 0.05 - vein * 0.05 + gr[i] * 0.01;
      a[i] = vein;
    }
  }
  return { h, a };
}

function marbleC(F, P, pat, alb, orm) {
  const n2 = F.n2;
  const cl = F.get('cloud');
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const c0 = hex(P.c0);
  const c1 = hex(P.c1);
  const c2 = hex(P.c2);
  const rb = P.rough;
  const a = pat.a;
  for (let i = 0, j = 0; i < n2; i++, j += 4) {
    const t = sat(cl[i] * 0.7 + mo[i] * 0.5 - 0.1);
    const vn = a[i] * 0.85;
    if (alb) {
      const k = 1 - vn;
      const r = (c0[0] + (c1[0] - c0[0]) * t) * k + c2[0] * vn;
      const g = (c0[1] + (c1[1] - c0[1]) * t) * k + c2[1] * vn;
      const bl = (c0[2] + (c1[2] - c0[2]) * t) * k + c2[2] * vn;
      put(alb, j, r, g, bl);
    }
    if (orm) putOrm(orm, j, 1 - a[i] * 0.1, sat(rb + a[i] * 0.15 + (gr[i] - 0.5) * 0.05), 0);
  }
}

function tilesP(F, P) {
  const N = F.N;
  const n2 = F.n2;
  const inv = 1 / N;
  const cl = F.get('cloud');
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const T = P.count ?? 4;
  const seed = P.seed ?? 5;
  const h = new Float32Array(n2);
  const a = new Float32Array(n2);
  const b = new Float32Array(n2);
  const c = new Float32Array(n2);
  for (let y = 0, i = 0; y < N; y++) {
    const tv = (y + 0.5) * inv * T + 0.5;
    const iv = Math.floor(tv) % T;
    const fv = tv - Math.floor(tv);
    for (let x = 0; x < N; x++, i++) {
      const tu = (x + 0.5) * inv * T + 0.5;
      const iu = Math.floor(tu) % T;
      const fu = tu - Math.floor(tu);
      const e = Math.min(Math.min(fu, 1 - fu), Math.min(fv, 1 - fv)) / T + (gr[i] - 0.5) * 0.005;
      const grout = 1 - sst(0.004, 0.012, e);
      const bev = sst(0.004, 0.03, e);
      const tone = hash2(iu, iv, seed);
      h[i] = bev * (0.55 + tone * 0.05 + cl[i] * 0.04) + gr[i] * 0.01 - grout * 0.25;
      a[i] = grout;
      b[i] = (iu + iv) & 1;
      c[i] = tone;
    }
  }
  return { h, a, b, c };
}

function tilesC(F, P, pat, alb, orm) {
  const n2 = F.n2;
  const cl = F.get('cloud');
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const c0 = hex(P.c0);
  const c1 = hex(P.c1);
  const c2 = hex(P.c2);
  const rb = P.rough;
  const a = pat.a;
  const b = pat.b;
  const c = pat.c;
  for (let i = 0, j = 0; i < n2; i++, j += 4) {
    const t = sat((c[i] - 0.5) * 0.35 + (cl[i] - 0.5) * 0.5 + 0.5);
    const gt = a[i];
    const wear = sst(0.5, 0.8, mo[i] * 0.6 + cl[i] * 0.5) * 0.4;
    if (alb) {
      const k = 1 - gt;
      const dk = 1 - wear * 0.35;
      const r = ((c0[0] + (c1[0] - c0[0]) * b[i]) * (0.85 + t * 0.3) * k + c2[0] * gt) * dk;
      const g = ((c0[1] + (c1[1] - c0[1]) * b[i]) * (0.85 + t * 0.3) * k + c2[1] * gt) * dk;
      const bl = ((c0[2] + (c1[2] - c0[2]) * b[i]) * (0.85 + t * 0.3) * k + c2[2] * gt) * dk;
      put(alb, j, r, g, bl);
    }
    if (orm) putOrm(orm, j, sat(1 - gt * 0.5), sat(rb + gt * 0.5 + wear * 0.25 + (gr[i] - 0.5) * 0.08), 0);
  }
}

function slateP(F, P) {
  const N = F.N;
  const n2 = F.n2;
  const inv = 1 / N;
  const cl = F.get('cloud');
  const gr = F.get('grain');
  const w = F.get('w8');
  const h = new Float32Array(n2);
  const a = new Float32Array(n2);
  const b = new Float32Array(n2);
  for (let y = 0, i = 0; y < N; y++) {
    const v = (y + 0.5) * inv;
    for (let x = 0; x < N; x++, i++) {
      const e = w.f2[i] - w.f1[i];
      const plate = sst(0, 0.16, e);
      const terr = w.id[i];
      const strata = Math.sin(TAU * (v * 22 + cl[i] * 3)) * 0.5 + 0.5;
      h[i] = plate * (0.3 + terr * 0.4) + cl[i] * 0.15 + strata * 0.04 + gr[i] * 0.03;
      a[i] = 1 - plate;
      b[i] = terr;
    }
  }
  return { h, a, b };
}

function slateC(F, P, pat, alb, orm) {
  const n2 = F.n2;
  const cl = F.get('cloud');
  const gr = F.get('grain');
  const c0 = hex(P.c0);
  const c1 = hex(P.c1);
  const c2 = hex(P.c2);
  const rb = P.rough;
  const a = pat.a;
  const b = pat.b;
  for (let i = 0, j = 0; i < n2; i++, j += 4) {
    const t = sat(b[i] * 0.8 + (cl[i] - 0.5) * 0.5 + 0.1);
    const ed = a[i] * 0.9;
    if (alb) {
      const k = 1 - ed;
      const dk = 0.9 + gr[i] * 0.2;
      const r = ((c0[0] + (c1[0] - c0[0]) * t) * k + c2[0] * ed) * dk;
      const g = ((c0[1] + (c1[1] - c0[1]) * t) * k + c2[1] * ed) * dk;
      const bl = ((c0[2] + (c1[2] - c0[2]) * t) * k + c2[2] * ed) * dk;
      put(alb, j, r, g, bl);
    }
    if (orm) putOrm(orm, j, sat(1 - a[i] * 0.5), sat(rb + a[i] * 0.15 + (gr[i] - 0.5) * 0.12), 0);
  }
}

function rockP(F, P) {
  const n2 = F.n2;
  const cl = F.get('cloud');
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const h = new Float32Array(n2);
  const a = new Float32Array(n2);
  for (let i = 0; i < n2; i++) {
    const r1 = 1 - Math.abs(2 * mo[i] - 1);
    const r2 = 1 - Math.abs(2 * cl[i] - 1);
    const hh = r1 * 0.5 + r2 * 0.35 + gr[i] * 0.12;
    h[i] = hh;
    a[i] = sat((0.62 - hh) * 2.2);
  }
  return { h, a };
}

function rockC(F, P, pat, alb, orm) {
  const n2 = F.n2;
  const cl = F.get('cloud');
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const c0 = hex(P.c0);
  const c1 = hex(P.c1);
  const c2 = hex(P.c2);
  const rb = P.rough;
  const a = pat.a;
  for (let i = 0, j = 0; i < n2; i++, j += 4) {
    const t = sat(mo[i] * 0.9 + (cl[i] - 0.5) * 0.6 - 0.1);
    const cv = a[i] * 0.8;
    if (alb) {
      const k = 1 - cv;
      const dk = 0.88 + gr[i] * 0.24;
      const r = ((c0[0] + (c1[0] - c0[0]) * t) * k + c2[0] * cv) * dk;
      const g = ((c0[1] + (c1[1] - c0[1]) * t) * k + c2[1] * cv) * dk;
      const bl = ((c0[2] + (c1[2] - c0[2]) * t) * k + c2[2] * cv) * dk;
      put(alb, j, r, g, bl);
    }
    if (orm) putOrm(orm, j, sat(1 - a[i] * 0.5), sat(rb + (gr[i] - 0.5) * 0.15), 0);
  }
}

function planksP(F, P) {
  const N = F.N;
  const n2 = F.n2;
  const inv = 1 / N;
  const cl = F.get('cloud');
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const fib = F.get('fiber');
  const B = P.boards ?? 4;
  const seed = P.seed ?? 7;
  const rough = P.sawn ?? 0;
  const h = new Float32Array(n2);
  const a = new Float32Array(n2);
  const b = new Float32Array(n2);
  const c = new Float32Array(n2);
  for (let y = 0, i = 0; y < N; y++) {
    const v = (y + 0.5) * inv;
    for (let x = 0; x < N; x++, i++) {
      const bu = (x + 0.5) * inv * B + 0.5;
      const bi = Math.floor(bu) % B;
      const fu = bu - Math.floor(bu);
      const e = Math.min(fu, 1 - fu) / B + (gr[i] - 0.5) * 0.004;
      const seam = 1 - sst(0.0015, 0.006, e);
      const tone = hash2(bi, 3, seed);
      const sy = (y + ((tone * N) | 0)) % N;
      const sx = (x + bi * 37) % N;
      const f = fib[sy * N + sx];
      const ring = Math.sin(TAU * (fu * 1.5 + cl[i] * 1.2 + tone * 7));
      const saw = rough > 0 ? (Math.sin(TAU * (v * 26 + f * 0.6)) * 0.5 + 0.5) * rough : 0;
      h[i] = (f * 0.5 + ring * 0.06 + gr[i] * 0.05 + mo[i] * 0.1 + saw * 0.12) * (1 - seam) - seam * 0.4 + tone * 0.06;
      a[i] = seam;
      b[i] = tone;
      c[i] = f;
    }
  }
  return { h, a, b, c };
}

function planksC(F, P, pat, alb, orm) {
  const n2 = F.n2;
  const cl = F.get('cloud');
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const c0 = hex(P.c0);
  const c1 = hex(P.c1);
  const c2 = hex(P.c2);
  const rb = P.rough;
  const a = pat.a;
  const b = pat.b;
  const c = pat.c;
  for (let i = 0, j = 0; i < n2; i++, j += 4) {
    const t = sat(c[i] * 1.15 - 0.12 + (b[i] - 0.5) * 0.45 + (cl[i] - 0.5) * 0.3);
    const sm = a[i] * 0.9;
    const dirt = sst(0.55, 0.85, mo[i] * 0.6 + cl[i] * 0.5) * (P.dirt ?? 0.3);
    if (alb) {
      const k = 1 - sm;
      const dk = (1 - dirt * 0.4) * (0.9 + gr[i] * 0.2);
      const r = ((c0[0] + (c1[0] - c0[0]) * t) * k + c2[0] * sm) * dk;
      const g = ((c0[1] + (c1[1] - c0[1]) * t) * k + c2[1] * sm) * dk;
      const bl = ((c0[2] + (c1[2] - c0[2]) * t) * k + c2[2] * sm) * dk;
      put(alb, j, r, g, bl);
    }
    if (orm) putOrm(orm, j, sat(1 - sm * 0.6), sat(rb + (c[i] - 0.5) * 0.2 + sm * 0.1 + dirt * 0.15), 0);
  }
}

function woodP(F, P) {
  const N = F.N;
  const n2 = F.n2;
  const inv = 1 / N;
  const cl = F.get('cloud');
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const fib = F.get('fiber');
  const h = new Float32Array(n2);
  const a = new Float32Array(n2);
  const b = new Float32Array(n2);
  for (let y = 0, i = 0; y < N; y++) {
    const v = (y + 0.5) * inv;
    for (let x = 0; x < N; x++, i++) {
      const f = fib[y * N + x];
      const ring = Math.sin(TAU * ((x + 0.5) * inv * 3 + cl[i] * 1.4 + v * 0));
      h[i] = f * 0.5 + ring * 0.07 + gr[i] * 0.05 + cl[i] * 0.12 + mo[i] * 0.08;
      a[i] = f;
      b[i] = sat(mo[i] * 0.7 + cl[i] * 0.5 - 0.1);
    }
  }
  return { h, a, b };
}

function woodC(F, P, pat, alb, orm) {
  const n2 = F.n2;
  const cl = F.get('cloud');
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const c0 = hex(P.c0);
  const c1 = hex(P.c1);
  const c2 = hex(P.c2);
  const rb = P.rough;
  const a = pat.a;
  const b = pat.b;
  for (let i = 0, j = 0; i < n2; i++, j += 4) {
    const t = sat(a[i] * 1.2 - 0.15 + (cl[i] - 0.5) * 0.35);
    const wear = b[i] * (P.wear ?? 0.3);
    if (alb) {
      const dk = (1 - wear * 0.35) * (0.9 + gr[i] * 0.2);
      const r = (c0[0] + (c1[0] - c0[0]) * t + (c2[0] - c0[0]) * wear) * dk;
      const g = (c0[1] + (c1[1] - c0[1]) * t + (c2[1] - c0[1]) * wear) * dk;
      const bl = (c0[2] + (c1[2] - c0[2]) * t + (c2[2] - c0[2]) * wear) * dk;
      put(alb, j, r, g, bl);
    }
    if (orm) putOrm(orm, j, 1 - sat(0.5 - a[i]) * 0.3, sat(rb + (a[i] - 0.5) * 0.22 + (mo[i] - 0.5) * 0.1), 0);
  }
}

function panelP(F, P) {
  const N = F.N;
  const n2 = F.n2;
  const inv = 1 / N;
  const cl = F.get('cloud');
  const gr = F.get('grain');
  const fib = F.get('fiber');
  const T = P.count ?? 2;
  const h = new Float32Array(n2);
  const a = new Float32Array(n2);
  const b = new Float32Array(n2);
  const c = new Float32Array(n2);
  for (let y = 0, i = 0; y < N; y++) {
    const pv = (y + 0.5) * inv * T + 0.5;
    const fv = pv - Math.floor(pv);
    for (let x = 0; x < N; x++, i++) {
      const pu = (x + 0.5) * inv * T + 0.5;
      const fu = pu - Math.floor(pu);
      const du = Math.min(fu, 1 - fu);
      const dv = Math.min(fv, 1 - fv);
      const d = Math.min(du, dv);
      const inner = sst(0.11, 0.135, d);
      const groove = sst(0.095, 0.115, d) * (1 - sst(0.125, 0.15, d));
      const f = dv < du ? fib[x * N + y] : fib[y * N + x];
      h[i] = 0.7 - inner * 0.22 - groove * 0.45 + f * 0.1 + cl[i] * 0.05 + gr[i] * 0.02;
      a[i] = groove;
      b[i] = inner;
      c[i] = f;
    }
  }
  return { h, a, b, c };
}

function panelC(F, P, pat, alb, orm) {
  const n2 = F.n2;
  const cl = F.get('cloud');
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const c0 = hex(P.c0);
  const c1 = hex(P.c1);
  const c2 = hex(P.c2);
  const rb = P.rough;
  const a = pat.a;
  const b = pat.b;
  const c = pat.c;
  for (let i = 0, j = 0; i < n2; i++, j += 4) {
    const t = sat(c[i] * 1.2 - 0.15 + (cl[i] - 0.5) * 0.3 + b[i] * 0.12);
    const gv = a[i] * 0.9;
    const dirt = sst(0.55, 0.85, mo[i] * 0.6 + cl[i] * 0.5) * 0.3;
    if (alb) {
      const k = 1 - gv;
      const dk = (1 - dirt * 0.35) * (0.9 + gr[i] * 0.2);
      const r = ((c0[0] + (c1[0] - c0[0]) * t) * k + c2[0] * gv) * dk;
      const g = ((c0[1] + (c1[1] - c0[1]) * t) * k + c2[1] * gv) * dk;
      const bl = ((c0[2] + (c1[2] - c0[2]) * t) * k + c2[2] * gv) * dk;
      put(alb, j, r, g, bl);
    }
    if (orm) putOrm(orm, j, sat(1 - gv * 0.55), sat(rb + (c[i] - 0.5) * 0.2 + gv * 0.15), 0);
  }
}

function parquetP(F, P) {
  const N = F.N;
  const n2 = F.n2;
  const inv = 1 / N;
  const cl = F.get('cloud');
  const gr = F.get('grain');
  const fib = F.get('fiber');
  const T = P.count ?? 4;
  const seed = P.seed ?? 9;
  const h = new Float32Array(n2);
  const a = new Float32Array(n2);
  const b = new Float32Array(n2);
  const c = new Float32Array(n2);
  for (let y = 0, i = 0; y < N; y++) {
    const bv = (y + 0.5) * inv * T + 0.5;
    const iv = Math.floor(bv) % T;
    const fv = bv - Math.floor(bv);
    for (let x = 0; x < N; x++, i++) {
      const bu = (x + 0.5) * inv * T + 0.5;
      const iu = Math.floor(bu) % T;
      const fu = bu - Math.floor(bu);
      const vert = (iu + iv) & 1;
      const s = vert ? fu : fv;
      const si = Math.floor(s * 4);
      const sf = s * 4 - si;
      const e = Math.min(Math.min(sf, 1 - sf) * 0.25, Math.min(Math.min(fu, 1 - fu), Math.min(fv, 1 - fv)));
      const gap = 1 - sst(0.003, 0.01, e);
      const tone = vert ? hash2(iu * 4 + si, iv, seed) : hash2(iu, iv * 4 + si, seed + 9);
      const f = vert ? fib[y * N + x] : fib[x * N + y];
      h[i] = (0.5 + tone * 0.1 + f * 0.12 + sst(0, 0.03, e) * 0.05) * (1 - gap) - gap * 0.35;
      a[i] = gap;
      b[i] = tone;
      c[i] = f;
    }
  }
  return { h, a, b, c };
}

function parquetC(F, P, pat, alb, orm) {
  const n2 = F.n2;
  const cl = F.get('cloud');
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const c0 = hex(P.c0);
  const c1 = hex(P.c1);
  const c2 = hex(P.c2);
  const rb = P.rough;
  const a = pat.a;
  const b = pat.b;
  const c = pat.c;
  for (let i = 0, j = 0; i < n2; i++, j += 4) {
    const t = sat(b[i] * 0.7 + c[i] * 0.6 - 0.2 + (cl[i] - 0.5) * 0.25);
    const gp = a[i] * 0.9;
    const dirt = sst(0.55, 0.85, mo[i] * 0.6 + cl[i] * 0.5) * 0.3;
    if (alb) {
      const k = 1 - gp;
      const dk = (1 - dirt * 0.35) * (0.92 + gr[i] * 0.16);
      const r = ((c0[0] + (c1[0] - c0[0]) * t) * k + c2[0] * gp) * dk;
      const g = ((c0[1] + (c1[1] - c0[1]) * t) * k + c2[1] * gp) * dk;
      const bl = ((c0[2] + (c1[2] - c0[2]) * t) * k + c2[2] * gp) * dk;
      put(alb, j, r, g, bl);
    }
    if (orm) putOrm(orm, j, sat(1 - gp * 0.5), sat(rb + (c[i] - 0.5) * 0.18 + gp * 0.2 + dirt * 0.2), 0);
  }
}

function leatherP(F, P) {
  const n2 = F.n2;
  const cl = F.get('cloud');
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const sc = F.get('scratch');
  const w = F.get('w20');
  const h = new Float32Array(n2);
  const a = new Float32Array(n2);
  const b = new Float32Array(n2);
  for (let i = 0; i < n2; i++) {
    const e = w.f2[i] - w.f1[i];
    const cell = sst(0, 0.22, e);
    h[i] = cell * 0.4 + cl[i] * 0.3 + mo[i] * 0.15 - sc[i] * 0.25 + gr[i] * 0.03;
    a[i] = 1 - cell;
    b[i] = sat(cl[i] * 1.3 - 0.2);
  }
  return { h, a, b };
}

function leatherC(F, P, pat, alb, orm) {
  const n2 = F.n2;
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const c0 = hex(P.c0);
  const c1 = hex(P.c1);
  const c2 = hex(P.c2);
  const rb = P.rough;
  const a = pat.a;
  const b = pat.b;
  for (let i = 0, j = 0; i < n2; i++, j += 4) {
    const gv = a[i] * 0.8;
    const wear = b[i] * (P.wear ?? 0.5);
    if (alb) {
      const k = 1 - gv;
      const dk = 0.92 + gr[i] * 0.16;
      const r = ((c0[0] + (c2[0] - c0[0]) * wear) * k + c1[0] * gv) * dk;
      const g = ((c0[1] + (c2[1] - c0[1]) * wear) * k + c1[1] * gv) * dk;
      const bl = ((c0[2] + (c2[2] - c0[2]) * wear) * k + c1[2] * gv) * dk;
      put(alb, j, r, g, bl);
    }
    if (orm) putOrm(orm, j, sat(1 - a[i] * 0.4), sat(rb + a[i] * 0.15 - b[i] * 0.12 + (mo[i] - 0.5) * 0.1), 0);
  }
}

function weaveP(F, P) {
  const N = F.N;
  const n2 = F.n2;
  const inv = 1 / N;
  const cl = F.get('cloud');
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const K = P.threads ?? 44;
  const h = new Float32Array(n2);
  const a = new Float32Array(n2);
  const b = new Float32Array(n2);
  for (let y = 0, i = 0; y < N; y++) {
    const tv = (y + 0.5) * inv * K;
    const iv = Math.floor(tv);
    const fv = tv - iv;
    const a2 = Math.sin(Math.PI * fv);
    for (let x = 0; x < N; x++, i++) {
      const tu = (x + 0.5) * inv * K;
      const iu = Math.floor(tu);
      const fu = tu - iu;
      const a1 = Math.sin(Math.PI * fu);
      const over = (iu + iv) & 1;
      const hh = over ? a1 * (0.55 + 0.45 * a2) : a2 * (0.55 + 0.45 * a1);
      h[i] = hh * 0.5 + mo[i] * 0.25 + cl[i] * 0.2 + gr[i] * 0.05;
      a[i] = hh;
      b[i] = sat(mo[i] * 0.6 + cl[i] * 0.5 - 0.1);
    }
  }
  return { h, a, b };
}

function weaveC(F, P, pat, alb, orm) {
  const n2 = F.n2;
  const gr = F.get('grain');
  const c0 = hex(P.c0);
  const c1 = hex(P.c1);
  const c2 = hex(P.c2);
  const rb = P.rough;
  const a = pat.a;
  const b = pat.b;
  for (let i = 0, j = 0; i < n2; i++, j += 4) {
    const t = sat(a[i] * 0.9 + (gr[i] - 0.5) * 0.35);
    const dirt = b[i] * (P.dirt ?? 0.4);
    if (alb) {
      const dk = 1 - dirt * 0.4;
      const r = (c0[0] + (c1[0] - c0[0]) * t + (c2[0] - c0[0]) * dirt) * dk;
      const g = (c0[1] + (c1[1] - c0[1]) * t + (c2[1] - c0[1]) * dirt) * dk;
      const bl = (c0[2] + (c1[2] - c0[2]) * t + (c2[2] - c0[2]) * dirt) * dk;
      put(alb, j, r, g, bl);
    }
    if (orm) putOrm(orm, j, sat(0.7 + a[i] * 0.3), sat(rb + (1 - a[i]) * 0.08), 0);
  }
}

function carpetP(F, P) {
  const N = F.N;
  const n2 = F.n2;
  const inv = 1 / N;
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const mi = F.get('micro');
  const h = new Float32Array(n2);
  const a = new Float32Array(n2);
  const b = new Float32Array(n2);
  for (let y = 0, i = 0; y < N; y++) {
    const v = (y + 0.5) * inv;
    for (let x = 0; x < N; x++, i++) {
      const u = (x + 0.5) * inv;
      const d1 = Math.abs(frac((u + v) * 2) - 0.5) * 2;
      const d2 = Math.abs(frac((u - v) * 2) - 0.5) * 2;
      const lat = Math.max(d1, d2);
      const line = sst(0.4, 0.48, lat);
      const dot = 1 - sst(0.1, 0.17, Math.min(d1, d2));
      const pt = sat(Math.max(line * 0.8, dot));
      const pile = mi[i] * 0.6 + gr[i] * 0.4;
      h[i] = pile * 0.5 + pt * 0.12 + mo[i] * 0.1;
      a[i] = pt;
      b[i] = pile;
    }
  }
  return { h, a, b };
}

function carpetC(F, P, pat, alb, orm) {
  const n2 = F.n2;
  const cl = F.get('cloud');
  const mo = F.get('mottle');
  const c0 = hex(P.c0);
  const c1 = hex(P.c1);
  const c2 = hex(P.c2);
  const rb = P.rough;
  const a = pat.a;
  const b = pat.b;
  for (let i = 0, j = 0; i < n2; i++, j += 4) {
    const pt = a[i] * 0.9;
    const sh = 0.72 + b[i] * 0.56;
    const dirt = sst(0.5, 0.85, mo[i] * 0.6 + cl[i] * 0.5) * 0.35;
    if (alb) {
      const k = 1 - pt;
      const r = ((c0[0] * k + c1[0] * pt) * sh + (c2[0] - c0[0]) * dirt) * (1 - dirt * 0.3);
      const g = ((c0[1] * k + c1[1] * pt) * sh + (c2[1] - c0[1]) * dirt) * (1 - dirt * 0.3);
      const bl = ((c0[2] * k + c1[2] * pt) * sh + (c2[2] - c0[2]) * dirt) * (1 - dirt * 0.3);
      put(alb, j, r, g, bl);
    }
    if (orm) putOrm(orm, j, sat(0.75 + b[i] * 0.25), sat(rb + (0.5 - b[i]) * 0.08), 0);
  }
}

function rubberP(F, P) {
  const n2 = F.n2;
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const mi = F.get('micro');
  const w = F.get('w20');
  const h = new Float32Array(n2);
  const a = new Float32Array(n2);
  for (let i = 0; i < n2; i++) {
    const bump = 1 - sat(w.f1[i] * 1.6);
    h[i] = bump * 0.45 + mi[i] * 0.2 + gr[i] * 0.1 + mo[i] * 0.08;
    a[i] = bump;
  }
  return { h, a };
}

function rubberC(F, P, pat, alb, orm) {
  const n2 = F.n2;
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const c0 = hex(P.c0);
  const c1 = hex(P.c1);
  const rb = P.rough;
  const a = pat.a;
  for (let i = 0, j = 0; i < n2; i++, j += 4) {
    const t = sat(a[i] * 0.6 + (mo[i] - 0.5) * 0.6 + (gr[i] - 0.5) * 0.3);
    if (alb) {
      const r = c0[0] + (c1[0] - c0[0]) * t;
      const g = c0[1] + (c1[1] - c0[1]) * t;
      const bl = c0[2] + (c1[2] - c0[2]) * t;
      put(alb, j, r, g, bl);
    }
    if (orm) putOrm(orm, j, sat(0.8 + a[i] * 0.2), sat(rb + (0.5 - a[i]) * 0.1), 0);
  }
}

function coalP(F, P) {
  const n2 = F.n2;
  const gr = F.get('grain');
  const w = F.get('w8');
  const h = new Float32Array(n2);
  const a = new Float32Array(n2);
  const b = new Float32Array(n2);
  for (let i = 0; i < n2; i++) {
    const e = w.f2[i] - w.f1[i];
    const facet = sst(0, 0.06, e);
    h[i] = facet * (0.3 + w.id[i] * 0.4) + (1 - sat(w.f1[i])) * 0.25 + gr[i] * 0.05;
    a[i] = 1 - facet;
    b[i] = w.id[i];
  }
  return { h, a, b };
}

function coalC(F, P, pat, alb, orm) {
  const n2 = F.n2;
  const gr = F.get('grain');
  const c0 = hex(P.c0);
  const c1 = hex(P.c1);
  const c2 = hex(P.c2);
  const rb = P.rough;
  const a = pat.a;
  const b = pat.b;
  for (let i = 0, j = 0; i < n2; i++, j += 4) {
    const t = sat(b[i] * 0.9 + (gr[i] - 0.5) * 0.3);
    const ed = a[i] * 0.9;
    if (alb) {
      const k = 1 - ed;
      const r = (c0[0] + (c1[0] - c0[0]) * t) * k + c2[0] * ed;
      const g = (c0[1] + (c1[1] - c0[1]) * t) * k + c2[1] * ed;
      const bl = (c0[2] + (c1[2] - c0[2]) * t) * k + c2[2] * ed;
      put(alb, j, r, g, bl);
    }
    if (orm) putOrm(orm, j, sat(1 - a[i] * 0.5), sat(rb + a[i] * 0.4 + (gr[i] - 0.5) * 0.2), 0);
  }
}

function dirtP(F, P) {
  const n2 = F.n2;
  const cl = F.get('cloud');
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const w = F.get('w20');
  const h = new Float32Array(n2);
  const a = new Float32Array(n2);
  const b = new Float32Array(n2);
  for (let i = 0; i < n2; i++) {
    const peb = sst(0.26, 0.1, w.f1[i]) * sst(0.45, 0.65, mo[i]);
    h[i] = cl[i] * 0.4 + mo[i] * 0.3 + gr[i] * 0.15 + peb * 0.3;
    a[i] = peb;
    b[i] = sat(cl[i] * 1.2 - 0.1);
  }
  return { h, a, b };
}

function dirtC(F, P, pat, alb, orm) {
  const n2 = F.n2;
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const c0 = hex(P.c0);
  const c1 = hex(P.c1);
  const c2 = hex(P.c2);
  const rb = P.rough;
  const a = pat.a;
  const b = pat.b;
  for (let i = 0, j = 0; i < n2; i++, j += 4) {
    const t = sat(b[i] * 0.7 + (mo[i] - 0.5) * 0.7 + (gr[i] - 0.5) * 0.4);
    const pb = a[i] * 0.85;
    if (alb) {
      const k = 1 - pb;
      const r = (c0[0] + (c1[0] - c0[0]) * t) * k + c2[0] * pb;
      const g = (c0[1] + (c1[1] - c0[1]) * t) * k + c2[1] * pb;
      const bl = (c0[2] + (c1[2] - c0[2]) * t) * k + c2[2] * pb;
      put(alb, j, r, g, bl);
    }
    if (orm) putOrm(orm, j, sat(0.85 + a[i] * 0.15), sat(rb - a[i] * 0.25 + (gr[i] - 0.5) * 0.1), 0);
  }
}

function gravelP(F, P) {
  const n2 = F.n2;
  const gr = F.get('grain');
  const w = F.get('w20');
  const h = new Float32Array(n2);
  const a = new Float32Array(n2);
  const b = new Float32Array(n2);
  for (let i = 0; i < n2; i++) {
    const e = w.f2[i] - w.f1[i];
    const top = sst(0.03, 0.32, e);
    h[i] = top * (0.25 + (1 - sat(w.f1[i] * 1.2)) * 0.5 + w.id[i] * 0.15) + gr[i] * 0.04;
    a[i] = 1 - top;
    b[i] = w.id[i];
  }
  return { h, a, b };
}

function gravelC(F, P, pat, alb, orm) {
  const n2 = F.n2;
  const cl = F.get('cloud');
  const gr = F.get('grain');
  const c0 = hex(P.c0);
  const c1 = hex(P.c1);
  const c2 = hex(P.c2);
  const c3 = hex(P.c3);
  const rb = P.rough;
  const a = pat.a;
  const b = pat.b;
  for (let i = 0, j = 0; i < n2; i++, j += 4) {
    const id = b[i];
    const t = sat(id * 1.6 - 0.3 + (cl[i] - 0.5) * 0.3);
    const tan = sst(0.62, 0.8, id);
    const gp = a[i] * 0.9;
    if (alb) {
      const dk = 0.88 + gr[i] * 0.24;
      let r = c0[0] + (c1[0] - c0[0]) * t;
      let g = c0[1] + (c1[1] - c0[1]) * t;
      let bl = c0[2] + (c1[2] - c0[2]) * t;
      r += (c2[0] - r) * tan;
      g += (c2[1] - g) * tan;
      bl += (c2[2] - bl) * tan;
      const k = 1 - gp;
      put(alb, j, (r * k + c3[0] * gp) * dk, (g * k + c3[1] * gp) * dk, (bl * k + c3[2] * gp) * dk);
    }
    if (orm) putOrm(orm, j, sat(1 - a[i] * 0.55), sat(rb + a[i] * 0.1 + (gr[i] - 0.5) * 0.14), 0);
  }
}

function grassP(F, P) {
  const n2 = F.n2;
  const cl = F.get('cloud');
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const mi = F.get('micro');
  const w = F.get('w20');
  const h = new Float32Array(n2);
  const a = new Float32Array(n2);
  const b = new Float32Array(n2);
  for (let i = 0; i < n2; i++) {
    const blade = 1 - sat(w.f1[i] * 1.5);
    h[i] = blade * 0.45 + gr[i] * 0.3 + mi[i] * 0.2 + mo[i] * 0.15;
    a[i] = blade;
    b[i] = sst(0.5, 0.75, mo[i] * 0.6 + cl[i] * 0.5);
  }
  return { h, a, b };
}

function grassC(F, P, pat, alb, orm) {
  const n2 = F.n2;
  const gr = F.get('grain');
  const c0 = hex(P.c0);
  const c1 = hex(P.c1);
  const c2 = hex(P.c2);
  const rb = P.rough;
  const a = pat.a;
  const b = pat.b;
  for (let i = 0, j = 0; i < n2; i++, j += 4) {
    const t = sat(a[i] * 0.7 + (gr[i] - 0.5) * 0.7 + 0.1);
    const dry = b[i] * 0.7;
    const sh = 0.55 + a[i] * 0.45;
    if (alb) {
      let r = c0[0] + (c1[0] - c0[0]) * t;
      let g = c0[1] + (c1[1] - c0[1]) * t;
      let bl = c0[2] + (c1[2] - c0[2]) * t;
      r += (c2[0] - r) * dry;
      g += (c2[1] - g) * dry;
      bl += (c2[2] - bl) * dry;
      put(alb, j, r * sh, g * sh, bl * sh);
    }
    if (orm) putOrm(orm, j, sat(0.6 + a[i] * 0.4), sat(rb + (0.5 - a[i]) * 0.1), 0);
  }
}

function hedgeP(F, P) {
  const n2 = F.n2;
  const gr = F.get('grain');
  const w = F.get('w20');
  const h = new Float32Array(n2);
  const a = new Float32Array(n2);
  const b = new Float32Array(n2);
  for (let i = 0; i < n2; i++) {
    const e = w.f2[i] - w.f1[i];
    const leaf = sst(0.02, 0.3, e);
    h[i] = leaf * (0.25 + w.id[i] * 0.45 + (1 - sat(w.f1[i] * 1.3)) * 0.2) + gr[i] * 0.05;
    a[i] = 1 - leaf;
    b[i] = w.id[i];
  }
  return { h, a, b };
}

function hedgeC(F, P, pat, alb, orm) {
  const n2 = F.n2;
  const cl = F.get('cloud');
  const gr = F.get('grain');
  const c0 = hex(P.c0);
  const c1 = hex(P.c1);
  const c2 = hex(P.c2);
  const rb = P.rough;
  const a = pat.a;
  const b = pat.b;
  for (let i = 0, j = 0; i < n2; i++, j += 4) {
    const t = sat(b[i] * 0.9 + (cl[i] - 0.5) * 0.4 + (gr[i] - 0.5) * 0.3);
    const gp = a[i] * 0.92;
    if (alb) {
      const k = 1 - gp;
      const r = (c0[0] + (c1[0] - c0[0]) * t) * k + c2[0] * gp;
      const g = (c0[1] + (c1[1] - c0[1]) * t) * k + c2[1] * gp;
      const bl = (c0[2] + (c1[2] - c0[2]) * t) * k + c2[2] * gp;
      put(alb, j, r, g, bl);
    }
    if (orm) putOrm(orm, j, sat(1 - a[i] * 0.6), sat(rb + a[i] * 0.08 + (gr[i] - 0.5) * 0.1), 0);
  }
}

function parchmentP(F, P) {
  const n2 = F.n2;
  const cl = F.get('cloud');
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const sc = F.get('scratch');
  const h = new Float32Array(n2);
  const a = new Float32Array(n2);
  const b = new Float32Array(n2);
  for (let i = 0; i < n2; i++) {
    h[i] = cl[i] * 0.25 + mo[i] * 0.2 - sc[i] * 0.15 + gr[i] * 0.04;
    a[i] = sc[i];
    b[i] = sst(0.5, 0.78, mo[i] * 0.55 + cl[i] * 0.55);
  }
  return { h, a, b };
}

function parchmentC(F, P, pat, alb, orm) {
  const n2 = F.n2;
  const gr = F.get('grain');
  const c0 = hex(P.c0);
  const c1 = hex(P.c1);
  const c2 = hex(P.c2);
  const rb = P.rough;
  const a = pat.a;
  const b = pat.b;
  for (let i = 0, j = 0; i < n2; i++, j += 4) {
    const st = b[i] * 0.75;
    const fb = a[i] * 0.5;
    const dk = 0.94 + gr[i] * 0.12;
    if (alb) {
      let r = c0[0] + (c1[0] - c0[0]) * st;
      let g = c0[1] + (c1[1] - c0[1]) * st;
      let bl = c0[2] + (c1[2] - c0[2]) * st;
      r += (c2[0] - r) * fb;
      g += (c2[1] - g) * fb;
      bl += (c2[2] - bl) * fb;
      put(alb, j, r * dk, g * dk, bl * dk);
    }
    if (orm) putOrm(orm, j, 1, sat(rb + (gr[i] - 0.5) * 0.1), 0);
  }
}

function skinP(F, P) {
  const n2 = F.n2;
  const cl = F.get('cloud');
  const mo = F.get('mottle');
  const mi = F.get('micro');
  const w = F.get('w20');
  const h = new Float32Array(n2);
  const a = new Float32Array(n2);
  const b = new Float32Array(n2);
  for (let i = 0; i < n2; i++) {
    const pore = sst(0.18, 0.04, w.f1[i]);
    h[i] = mo[i] * 0.3 + cl[i] * 0.25 - pore * 0.2 + mi[i] * 0.08;
    a[i] = pore;
    b[i] = sat(cl[i] * 0.7 + mo[i] * 0.5 - 0.1);
  }
  return { h, a, b };
}

function skinC(F, P, pat, alb, orm) {
  const n2 = F.n2;
  const gr = F.get('grain');
  const c0 = hex(P.c0);
  const c1 = hex(P.c1);
  const c2 = hex(P.c2);
  const rb = P.rough;
  const a = pat.a;
  const b = pat.b;
  for (let i = 0, j = 0; i < n2; i++, j += 4) {
    const rd = b[i] * 0.7;
    const pr = a[i] * 0.6;
    const dk = 0.95 + gr[i] * 0.1;
    if (alb) {
      let r = c0[0] + (c1[0] - c0[0]) * rd;
      let g = c0[1] + (c1[1] - c0[1]) * rd;
      let bl = c0[2] + (c1[2] - c0[2]) * rd;
      r += (c2[0] - r) * pr;
      g += (c2[1] - g) * pr;
      bl += (c2[2] - bl) * pr;
      put(alb, j, r * dk, g * dk, bl * dk);
    }
    if (orm) putOrm(orm, j, sat(1 - a[i] * 0.3), sat(rb + a[i] * 0.15 + (gr[i] - 0.5) * 0.1), 0);
  }
}

function waterP(F, P) {
  const N = F.N;
  const n2 = F.n2;
  const inv = 1 / N;
  const cl = F.get('cloud');
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const w = F.get('w8');
  const h = new Float32Array(n2);
  const a = new Float32Array(n2);
  for (let y = 0, i = 0; y < N; y++) {
    const v = (y + 0.5) * inv;
    for (let x = 0; x < N; x++, i++) {
      const u = (x + 0.5) * inv;
      const s1 = Math.sin(TAU * (3 * u + 2 * v) + cl[i] * 7);
      const s2 = Math.sin(TAU * (2 * u - 4 * v) + mo[i] * 6);
      const rip = sat((s1 * 0.35 + s2 * 0.25 + (1 - w.f1[i]) * 0.3 + gr[i] * 0.1) * 0.5 + 0.5);
      h[i] = rip;
      a[i] = rip;
    }
  }
  return { h, a };
}

function waterC(F, P, pat, alb, orm) {
  const n2 = F.n2;
  const c0 = hex(P.c0);
  const c1 = hex(P.c1);
  const rb = P.rough;
  const a = pat.a;
  for (let i = 0, j = 0; i < n2; i++, j += 4) {
    const t = a[i];
    if (alb) put(alb, j, c0[0] + (c1[0] - c0[0]) * t, c0[1] + (c1[1] - c0[1]) * t, c0[2] + (c1[2] - c0[2]) * t);
    if (orm) putOrm(orm, j, 1, sat(rb + (0.5 - t) * 0.04), 0);
  }
}

function frostP(F, P) {
  const n2 = F.n2;
  const mo = F.get('mottle');
  const gr = F.get('grain');
  const mi = F.get('micro');
  const h = new Float32Array(n2);
  const a = new Float32Array(n2);
  for (let i = 0; i < n2; i++) {
    h[i] = mi[i] * 0.4 + gr[i] * 0.35 + mo[i] * 0.1;
    a[i] = gr[i];
  }
  return { h, a };
}

function frostC(F, P, pat, alb, orm) {
  const n2 = F.n2;
  const c0 = hex(P.c0);
  const c1 = hex(P.c1);
  const rb = P.rough;
  const a = pat.a;
  for (let i = 0, j = 0; i < n2; i++, j += 4) {
    const t = sat(a[i] * 1.2 - 0.1);
    if (alb) put(alb, j, c0[0] + (c1[0] - c0[0]) * t, c0[1] + (c1[1] - c0[1]) * t, c0[2] + (c1[2] - c0[2]) * t);
    if (orm) putOrm(orm, j, 1, sat(rb + (t - 0.5) * 0.2), 0);
  }
}

const KINDS = {
  metal: { p: metalP, c: metalC },
  rust: { p: rustP, c: rustC },
  stone: { p: stoneP, c: stoneC },
  blocks: { p: blocksP, c: blocksC },
  brick: { p: brickP, c: brickC },
  cobble: { p: cobbleP, c: cobbleC },
  marble: { p: marbleP, c: marbleC },
  tiles: { p: tilesP, c: tilesC },
  slate: { p: slateP, c: slateC },
  rock: { p: rockP, c: rockC },
  planks: { p: planksP, c: planksC },
  wood: { p: woodP, c: woodC },
  panel: { p: panelP, c: panelC },
  parquet: { p: parquetP, c: parquetC },
  leather: { p: leatherP, c: leatherC },
  weave: { p: weaveP, c: weaveC },
  carpet: { p: carpetP, c: carpetC },
  rubber: { p: rubberP, c: rubberC },
  coal: { p: coalP, c: coalC },
  dirt: { p: dirtP, c: dirtC },
  gravel: { p: gravelP, c: gravelC },
  grass: { p: grassP, c: grassC },
  hedge: { p: hedgeP, c: hedgeC },
  parchment: { p: parchmentP, c: parchmentC },
  skin: { p: skinP, c: skinC },
  water: { p: waterP, c: waterC },
  frost: { p: frostP, c: frostC },
};

export function patternMaps(kind, F, P) {
  const k = KINDS[kind];
  if (!k) throw new Error(`неизвестный вид текстуры "${kind}"`);
  return k.p(F, P);
}

export function albedoMaps(kind, F, P, pat) {
  const k = KINDS[kind];
  if (!k) throw new Error(`неизвестный вид текстуры "${kind}"`);
  const alb = alloc(F.n2);
  k.c(F, P, pat, alb, null);
  return alb;
}

export function ormMaps(kind, F, P, pat) {
  const k = KINDS[kind];
  if (!k) throw new Error(`неизвестный вид текстуры "${kind}"`);
  const orm = alloc(F.n2);
  k.c(F, P, pat, null, orm);
  return orm;
}

export function normalMaps(h, N, strength) {
  const out = alloc(N * N);
  const s = strength * N * 0.5;
  for (let y = 0, i = 0, j = 0; y < N; y++) {
    const yu = ((y + N - 1) % N) * N;
    const yd = ((y + 1) % N) * N;
    const yc = y * N;
    for (let x = 0; x < N; x++, i++, j += 4) {
      const xl = (x + N - 1) % N;
      const xr = (x + 1) % N;
      const nx = (h[yc + xl] - h[yc + xr]) * s;
      const ny = (h[yu + x] - h[yd + x]) * s;
      const inv = 127.5 / Math.sqrt(nx * nx + ny * ny + 1);
      out[j] = nx * inv + 127.5;
      out[j + 1] = ny * inv + 127.5;
      out[j + 2] = inv + 127.5;
      out[j + 3] = 255;
    }
  }
  return out;
}

export function flatMaps(size, color, rough, metal) {
  const n2 = size * size;
  const albedo = alloc(n2);
  const orm = alloc(n2);
  const normal = alloc(n2);
  const c = hex(color);
  for (let i = 0, j = 0; i < n2; i++, j += 4) {
    put(albedo, j, c[0], c[1], c[2]);
    putOrm(orm, j, 1, rough, metal);
    put(normal, j, 127.5, 127.5, 255);
  }
  return { albedo, orm, normal };
}

export function dataTexture(data, size, srgb) {
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
}

export const TEXTURE_KINDS = Object.keys(KINDS);
