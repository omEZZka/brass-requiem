import { PROPS_ARCH } from './props_arch.js';
import { PROPS_DECOR } from './props_decor.js';
import * as THREE from 'three';
import { TAU, mulberry32 } from '../core/mathutil.js';

const HALF = Math.PI / 2;
const QUARTER = Math.PI / 4;
const SERIF = "Georgia, 'Times New Roman', serif";
const CANVAS_CACHE = new Map();
const BEAM_CACHE = new Map();

const T3 = (P) => P.THREE || THREE;

function matOf(P, m) {
  return typeof m === 'string' ? P.mats.get(m) : m;
}

function buildMeshes(P, parts, parent, dynamic) {
  const g = P.geom;
  const T = T3(P);
  for (const [m, list] of parts) {
    if (!list.length) continue;
    const mat = matOf(P, m);
    const geo = g.merge(list);
    if (typeof m === 'string') g.boxUV(geo, (mat.userData && mat.userData.tile) || 1);
    const mesh = new T.Mesh(geo, mat);
    const nm = typeof m === 'string' ? m : '';
    mesh.castShadow = !(nm === 'glass' || nm.indexOf('glow') === 0 || mat.transparent === true);
    mesh.receiveShadow = true;
    if (dynamic) mesh.userData.dynamic = true;
    parent.add(mesh);
  }
}

function asm(P) {
  const group = new (T3(P).Group)();
  const parts = new Map();
  const api = {
    group,
    add(mat, ...geos) {
      let l = parts.get(mat);
      if (!l) parts.set(mat, (l = []));
      for (let i = 0; i < geos.length; i++) if (geos[i]) l.push(geos[i]);
      return api;
    },
    done() {
      buildMeshes(P, parts, group, false);
      return group;
    },
  };
  return api;
}

function dyn(P, pos, rot) {
  const group = new (T3(P).Group)();
  group.userData.dynamic = true;
  if (pos) group.position.set(pos[0], pos[1], pos[2]);
  if (rot) group.rotation.set(rot[0], rot[1], rot[2]);
  const parts = new Map();
  const api = {
    group,
    add(mat, ...geos) {
      let l = parts.get(mat);
      if (!l) parts.set(mat, (l = []));
      for (let i = 0; i < geos.length; i++) if (geos[i]) l.push(geos[i]);
      return api;
    },
    done() {
      buildMeshes(P, parts, group, true);
      return group;
    },
  };
  return api;
}

function aabb(x0, y0, z0, x1, y1, z1, surface) {
  return { min: [x0, y0, z0], max: [x1, y1, z1], surface: surface || 'wood' };
}

function light(x, y, z, color, intensity, distance, flicker) {
  return {
    pos: [x, y, z],
    color: color === undefined ? 0xffc878 : color,
    intensity: intensity === undefined ? 30 : intensity,
    distance: distance === undefined ? 10 : distance,
    flicker: flicker === undefined ? 0.12 : flicker,
  };
}

function emitter(type, pos, dir, rate, spread) {
  return { type, pos, dir, rate: rate === undefined ? 1 : rate, spread: spread === undefined ? 0.3 : spread };
}

function place(g, parts, x, y, z, ry, s) {
  for (let i = 0; i < parts.length; i++) g.xf(parts[i][1], { p: [x, y, z], r: [0, ry || 0, 0], s: s === undefined ? 1 : s });
  return parts;
}

function put(a, parts) {
  for (let i = 0; i < parts.length; i++) a.add(parts[i][0], parts[i][1]);
  return a;
}

function studs(g, pts, r) {
  const base = g.sphere(r || 0.012, 5, 3, 0.2);
  const out = [];
  for (let i = 0; i < pts.length; i++) out.push(g.xf(base.clone(), { p: pts[i] }));
  return g.merge(out);
}

function studLine(g, a, b, n, r) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
  }
  return studs(g, pts, r);
}

function ringFlat(g, R, r, rs, ts) {
  return g.xf(g.torus(R, r, rs || 5, ts || 14), { r: [HALF, 0, 0] });
}

function lantern(g, r, h, glass, frame) {
  const { cyl, cone, sphere, box, torus, xf } = g;
  const parts = [];
  const capH = r * 0.8;
  const yTop = -0.02 - capH;
  parts.push([frame, xf(torus(r * 0.26, r * 0.07, 4, 8), { p: [0, -0.01, 0] })]);
  parts.push([frame, xf(cone(r * 1.28, capH, 6), { p: [0, -0.02 - capH / 2, 0] })]);
  parts.push([glass, xf(cyl(r, r, h, 6), { p: [0, yTop - h / 2, 0] })]);
  parts.push([frame, xf(cyl(r * 1.08, r * 0.7, 0.035, 6), { p: [0, yTop - h - 0.017, 0] })]);
  parts.push([frame, xf(sphere(r * 0.2, 6, 4), { p: [0, yTop - h - 0.06, 0] })]);
  for (let i = 0; i < 6; i++) {
    const an = (i / 6) * TAU + TAU / 12;
    parts.push([frame, xf(box(r * 0.11, h, r * 0.11), { p: [Math.cos(an) * r * 0.98, yTop - h / 2, Math.sin(an) * r * 0.98], r: [0, -an, 0] })]);
  }
  return parts;
}

function crateBody(g, s, mat, iron) {
  const { box, xf } = g;
  const parts = [];
  const c = s / 2;
  const t = s * 0.09;
  const im = iron || 'iron';
  parts.push([mat, box(s - t, s - t, s - t)]);
  for (let sx = -1; sx <= 1; sx += 2) {
    for (let sz = -1; sz <= 1; sz += 2) {
      parts.push([mat, xf(box(t, s, t), { p: [sx * (c - t / 2), 0, sz * (c - t / 2)] })]);
      parts.push([mat, xf(box(s, t, t), { p: [0, sx * (c - t / 2), sz * (c - t / 2)] })]);
      parts.push([mat, xf(box(t, t, s), { p: [sx * (c - t / 2), sz * (c - t / 2), 0] })]);
    }
  }
  const d = (s - t * 2) * 1.38;
  parts.push([mat, xf(box(d, t * 0.9, t * 0.5), { p: [0, 0, c - t * 0.28], r: [0, 0, QUARTER] })]);
  parts.push([mat, xf(box(d, t * 0.9, t * 0.5), { p: [0, 0, -c + t * 0.28], r: [0, 0, -QUARTER] })]);
  parts.push([mat, xf(box(t * 0.5, t * 0.9, d), { p: [c - t * 0.28, 0, 0], r: [QUARTER, 0, 0] })]);
  parts.push([mat, xf(box(t * 0.5, t * 0.9, d), { p: [-c + t * 0.28, 0, 0], r: [-QUARTER, 0, 0] })]);
  const k = c - t * 0.55;
  for (let sx = -1; sx <= 1; sx += 2) {
    for (let sy = -1; sy <= 1; sy += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        parts.push([im, xf(box(t * 1.5, t * 1.5, t * 1.5), { p: [sx * k, sy * k, sz * k] })]);
      }
    }
  }
  return parts;
}

function wheel(g, r, t, spokes, rimMat, hubMat) {
  const { torus, cyl, box, xf } = g;
  const parts = [];
  const rm = rimMat || 'wood_dark';
  const hm = hubMat || 'iron';
  parts.push([rm, torus(r - t * 0.55, t * 0.6, 5, 14)]);
  parts.push([hm, torus(r + t * 0.05, t * 0.2, 4, 14)]);
  parts.push([hm, xf(cyl(r * 0.2, r * 0.2, t * 2.4, 10), { r: [HALF, 0, 0] })]);
  for (let i = 0; i < spokes; i++) {
    parts.push([rm, xf(box(r * 1.86, r * 0.1, t * 0.6), { r: [0, 0, (i / spokes) * TAU] })]);
  }
  return parts;
}

function doubleLathe(g, profile, seg) {
  const inner = [];
  for (let i = profile.length - 1; i >= 0; i--) inner.push([profile[i][0] * 0.96, profile[i][1]]);
  return [g.lathe(profile, seg), g.lathe(inner, seg)];
}

function beamMat(P) {
  let m = BEAM_CACHE.get('beam');
  if (!m) {
    const T = T3(P);
    m = new T.MeshBasicMaterial({
      color: 0xffe2a8,
      transparent: true,
      opacity: 0.12,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
      fog: false,
    });
    m.userData = { tile: 1, surface: 'glass', beam: true };
    BEAM_CACHE.set('beam', m);
  }
  return m;
}

function canvasSize(w, h, ppm, max) {
  const k0 = ppm || 320;
  const mx = max || 512;
  let cw = w * k0;
  let ch = h * k0;
  const k = Math.min(1, mx / Math.max(cw, ch));
  cw = Math.max(32, Math.round(cw * k));
  ch = Math.max(32, Math.round(ch * k));
  return [cw, ch];
}

function canvasMat(P, key, cw, ch, draw, opts) {
  const o = opts || {};
  const k = `${key}|${o.surface || 'wood'}|${o.metal || 0}|${o.rough === undefined ? 0.85 : o.rough}|${o.double ? 1 : 0}`;
  let mat = CANVAS_CACHE.get(k);
  if (mat) return mat;
  const T = T3(P);
  mat = new T.MeshStandardMaterial({
    roughness: o.rough === undefined ? 0.85 : o.rough,
    metalness: o.metal || 0,
    side: o.double ? T.DoubleSide : T.FrontSide,
  });
  mat.userData = { tile: 1, surface: o.surface || 'wood', canvas: true };
  if (typeof document !== 'undefined' && document.createElement) {
    const cv = document.createElement('canvas');
    cv.width = cw;
    cv.height = ch;
    const ctx = cv.getContext('2d');
    if (ctx) {
      try {
        draw(ctx, cw, ch);
      } catch (err) {
        console.warn(`[props] не удалось нарисовать текстуру "${key}":`, err);
      }
    }
    const tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    mat.map = tex;
  } else {
    console.warn(`[props] canvas недоступен, текстура "${key}" пропущена`);
  }
  CANVAS_CACHE.set(k, mat);
  return mat;
}

function fitText(ctx, text, maxW, size, weight) {
  let s = Math.max(6, Math.round(size));
  const w = weight || 'bold';
  for (let i = 0; i < 14; i++) {
    ctx.font = `${w} ${s}px ${SERIF}`;
    if (ctx.measureText(text).width <= maxW || s <= 7) break;
    s = Math.max(7, Math.round(s * 0.88));
  }
  return s;
}

function label(ctx, text, x, y, maxW, size, color, weight) {
  fitText(ctx, text, maxW, size, weight);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function gearPath(ctx, cx, cy, r, teeth) {
  const step = TAU / teeth;
  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    ctx.lineTo(cx + Math.cos(a - step * 0.3) * r * 0.84, cy + Math.sin(a - step * 0.3) * r * 0.84);
    ctx.lineTo(cx + Math.cos(a - step * 0.16) * r, cy + Math.sin(a - step * 0.16) * r);
    ctx.lineTo(cx + Math.cos(a + step * 0.16) * r, cy + Math.sin(a + step * 0.16) * r);
    ctx.lineTo(cx + Math.cos(a + step * 0.3) * r * 0.84, cy + Math.sin(a + step * 0.3) * r * 0.84);
  }
  ctx.closePath();
}

function artPalette(mode) {
  if (mode === 'blueprint') return { bg: '#0f2d4a', bg2: '#18446a', ink: '#d8ecff', acc: '#8fd0ff', dim: '#4f7ea8', text: '#eaf4ff' };
  if (mode === 'poster') return { bg: '#d2bf94', bg2: '#e2d3ac', ink: '#231a12', acc: '#8c1c13', dim: '#6d5a3c', text: '#231a12' };
  return { bg: '#241b14', bg2: '#4b3a28', ink: '#e6d5b0', acc: '#c98a3a', dim: '#7a6548', text: '#f0dfb8' };
}

function artGuild(ctx, w, h, p) {
  const cx = w / 2;
  const cy = h * 0.4;
  const r = Math.min(w, h) * 0.28;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = p.dim;
  for (let i = 0; i < 16; i++) {
    ctx.rotate(TAU / 16);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(r * 3, -r * 0.17);
    ctx.lineTo(r * 3, r * 0.17);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
  ctx.fillStyle = p.acc;
  gearPath(ctx, cx, cy, r, 12);
  ctx.fill();
  ctx.fillStyle = p.bg;
  gearPath(ctx, cx, cy, r * 0.64, 10);
  ctx.fill();
  ctx.fillStyle = p.ink;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.32, 0, TAU);
  ctx.fill();
  ctx.fillStyle = p.bg2;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.14, 0, TAU);
  ctx.fill();
  label(ctx, 'ГИЛЬДИЯ ЧАСОВЩИКОВ', cx, h * 0.79, w * 0.88, h * 0.12, p.text);
  label(ctx, 'ПРОГРЕСС — ЭТО ПОРЯДОК', cx, h * 0.91, w * 0.8, h * 0.08, p.acc);
}

function artWanted(ctx, w, h, p) {
  const cx = w / 2;
  const fx = w * 0.2;
  const fy = h * 0.16;
  const fw = w * 0.6;
  const fh = h * 0.5;
  label(ctx, 'РАЗЫСКИВАЕТСЯ', cx, h * 0.085, w * 0.9, h * 0.095, p.acc);
  ctx.fillStyle = p.dim;
  ctx.fillRect(fx - w * 0.012, fy - w * 0.012, fw + w * 0.024, fh + w * 0.024);
  ctx.fillStyle = p.bg2;
  ctx.fillRect(fx, fy, fw, fh);
  ctx.fillStyle = p.ink;
  ctx.beginPath();
  ctx.arc(cx, fy + fh * 0.42, fw * 0.19, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - fw * 0.36, fy + fh);
  ctx.quadraticCurveTo(cx, fy + fh * 0.52, cx + fw * 0.36, fy + fh);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(cx - fw * 0.27, fy + fh * 0.24, fw * 0.54, fh * 0.045);
  ctx.fillRect(cx - fw * 0.17, fy + fh * 0.05, fw * 0.34, fh * 0.2);
  label(ctx, 'КАСПАР ВЕЙН', cx, h * 0.73, w * 0.86, h * 0.075, p.ink);
  label(ctx, 'НАГРАДА: 10 000 ШЕСТЕРЁН', cx, h * 0.83, w * 0.9, h * 0.06, p.acc);
  label(ctx, 'Гильдия Часовщиков', cx, h * 0.92, w * 0.7, h * 0.05, p.dim, 'normal');
}

function artPortrait(ctx, w, h, p) {
  const cx = w / 2;
  const cy = h * 0.45;
  ctx.fillStyle = p.dim;
  ctx.beginPath();
  ctx.ellipse(cx, cy, w * 0.31, h * 0.39, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = p.bg2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, w * 0.28, h * 0.36, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = p.ink;
  ctx.beginPath();
  ctx.arc(cx, cy - h * 0.07, w * 0.095, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.2, cy + h * 0.34);
  ctx.quadraticCurveTo(cx, cy - h * 0.02, cx + w * 0.2, cy + h * 0.34);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(cx - w * 0.14, cy - h * 0.2, w * 0.28, h * 0.045);
  ctx.fillRect(cx - w * 0.09, cy - h * 0.31, w * 0.18, h * 0.12);
  ctx.fillStyle = p.acc;
  ctx.fillRect(cx - w * 0.17, cy + h * 0.38, w * 0.34, h * 0.07);
  label(ctx, 'МАСТЕР РЭТ', cx, h * 0.94, w * 0.7, h * 0.075, p.text);
}

function artLandscape(ctx, w, h, p, mode) {
  const sky = mode === 'poster' ? ['#b9a57c', '#d6c49a', '#ece0c4'] : ['#263650', '#c8763a', '#f2c574'];
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, sky[0]);
  g.addColorStop(0.6, sky[1]);
  g.addColorStop(1, sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = mode === 'poster' ? '#f4ead2' : '#ffe6a8';
  ctx.beginPath();
  ctx.arc(w * 0.72, h * 0.6, Math.min(w, h) * 0.09, 0, TAU);
  ctx.fill();
  const dark = mode === 'poster' ? p.dim : '#1c1a22';
  const mid = mode === 'poster' ? p.ink : '#3a2c2a';
  ctx.fillStyle = dark;
  for (let i = 0; i < 7; i++) {
    const x = (i / 7) * w + w * 0.02;
    const bw = w * 0.11;
    const bh = h * (0.16 + ((i * 37) % 5) * 0.045);
    ctx.fillRect(x, h * 0.72 - bh, bw, bh);
    ctx.beginPath();
    ctx.moveTo(x - bw * 0.15, h * 0.72);
    ctx.lineTo(x + bw * 1.15, h * 0.72);
    ctx.lineTo(x + bw * 0.5, h * 0.84);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = mid;
  for (let i = 0; i < 6; i++) {
    const x = w * (0.12 + i * 0.17);
    const y = h * (0.2 + ((i * 53) % 4) * 0.07);
    const s = Math.min(w, h) * (0.1 + (i % 3) * 0.035);
    ctx.beginPath();
    ctx.ellipse(x, y, s * 1.5, s * 0.5, 0, 0, TAU);
    ctx.fill();
    ctx.fillRect(x - s * 0.3, y + s * 0.5, s * 0.6, s * 0.22);
    ctx.beginPath();
    ctx.moveTo(x - s * 1.5, y);
    ctx.lineTo(x - s * 2, y - s * 0.45);
    ctx.lineTo(x - s * 2, y + s * 0.45);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = mode === 'poster' ? '#efe5cc' : '#e9d9c0';
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.ellipse(w * (i / 8), h * 0.9, w * 0.13, h * 0.07, 0, 0, TAU);
    ctx.fill();
  }
}

function artPlaybill(ctx, w, h, p) {
  const cx = w / 2;
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = Math.max(2, h * 0.006);
  ctx.strokeRect(w * 0.06, h * 0.05, w * 0.88, h * 0.9);
  label(ctx, 'ТЕАТР «МЕДНЫЙ РЕКВИЕМ»', cx, h * 0.13, w * 0.78, h * 0.06, p.ink);
  ctx.fillStyle = p.acc;
  ctx.fillRect(w * 0.14, h * 0.18, w * 0.72, h * 0.006);
  label(ctx, 'ПРЕМЬЕРА', cx, h * 0.27, w * 0.8, h * 0.11, p.acc);
  label(ctx, '«Часовщик и Гильдия»', cx, h * 0.4, w * 0.82, h * 0.07, p.ink, 'italic');
  ctx.fillStyle = p.dim;
  gearPath(ctx, cx, h * 0.56, Math.min(w, h) * 0.11, 10);
  ctx.fill();
  ctx.fillStyle = p.bg;
  ctx.beginPath();
  ctx.arc(cx, h * 0.56, Math.min(w, h) * 0.045, 0, TAU);
  ctx.fill();
  label(ctx, 'ПЬЕСА В ТРЁХ ДЕЙСТВИЯХ', cx, h * 0.71, w * 0.8, h * 0.05, p.dim);
  label(ctx, 'Плата: 5 шестерён', cx, h * 0.8, w * 0.8, h * 0.055, p.acc);
  label(ctx, 'Ежедневно в 7 вечера', cx, h * 0.89, w * 0.7, h * 0.045, p.ink, 'normal');
}

function artMechanism(ctx, w, h, p, variant, title) {
  ctx.strokeStyle = p.ink;
  ctx.fillStyle = p.ink;
  ctx.lineWidth = Math.max(1.5, Math.min(w, h) * 0.006);
  const u = Math.min(w, h);
  const cx = w / 2;
  const cy = h * 0.52;
  const circle = (x, y, r, fill) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    if (fill) ctx.fill();
    else ctx.stroke();
  };
  const rect = (x, y, rw, rh, fill) => {
    if (fill) ctx.fillRect(x, y, rw, rh);
    else ctx.strokeRect(x, y, rw, rh);
  };
  const dim = (x0, y0, x1, y1) => {
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.restore();
  };
  if (variant === 1) {
    ctx.beginPath();
    ctx.ellipse(cx, cy - u * 0.05, u * 0.34, u * 0.13, 0, 0, TAU);
    ctx.stroke();
    for (let i = 1; i < 6; i++) {
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy - u * 0.05, u * 0.34, u * 0.13, 0, 0, TAU);
      ctx.restore();
      void i;
      break;
    }
    rect(cx - u * 0.1, cy + u * 0.1, u * 0.2, u * 0.06);
    ctx.beginPath();
    ctx.moveTo(cx - u * 0.3, cy - u * 0.05);
    ctx.lineTo(cx - u * 0.42, cy - u * 0.15);
    ctx.lineTo(cx - u * 0.42, cy + u * 0.05);
    ctx.closePath();
    ctx.stroke();
    circle(cx + u * 0.4, cy + u * 0.02, u * 0.05);
    dim(cx - u * 0.34, cy - u * 0.24, cx + u * 0.34, cy - u * 0.24);
    label(ctx, 'ДИРИЖАБЛЬ «ЗЕНИТ»', cx, h * 0.9, w * 0.8, h * 0.07, p.text);
  } else if (variant === 2) {
    circle(cx, cy - u * 0.26, u * 0.08);
    rect(cx - u * 0.12, cy - u * 0.17, u * 0.24, u * 0.28);
    gearPath(ctx, cx, cy - u * 0.05, u * 0.07, 8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - u * 0.12, cy - u * 0.13);
    ctx.lineTo(cx - u * 0.24, cy + u * 0.06);
    ctx.moveTo(cx + u * 0.12, cy - u * 0.13);
    ctx.lineTo(cx + u * 0.24, cy + u * 0.06);
    ctx.stroke();
    rect(cx - u * 0.09, cy + u * 0.11, u * 0.07, u * 0.2);
    rect(cx + u * 0.02, cy + u * 0.11, u * 0.07, u * 0.2);
    dim(cx - u * 0.3, cy - u * 0.34, cx - u * 0.3, cy + u * 0.31);
    label(ctx, 'АВТОМАТОН-СТРАЖ', cx, h * 0.92, w * 0.8, h * 0.07, p.text);
  } else if (variant === 3) {
    const gs = [
      [cx - u * 0.2, cy, u * 0.17, 14],
      [cx + u * 0.12, cy - u * 0.1, u * 0.12, 10],
      [cx + u * 0.2, cy + u * 0.17, u * 0.09, 8],
    ];
    for (const q of gs) {
      gearPath(ctx, q[0], q[1], q[2], q[3]);
      ctx.stroke();
      circle(q[0], q[1], q[2] * 0.2);
    }
    dim(cx - u * 0.4, cy + u * 0.3, cx + u * 0.35, cy + u * 0.3);
    label(ctx, 'ЗУБЧАТАЯ ПЕРЕДАЧА', cx, h * 0.92, w * 0.8, h * 0.07, p.text);
  } else if (variant === 4) {
    rect(cx - u * 0.16, cy - u * 0.14, u * 0.32, u * 0.34);
    ctx.beginPath();
    ctx.arc(cx, cy - u * 0.14, u * 0.16, Math.PI, 0);
    ctx.stroke();
    circle(cx + u * 0.26, cy - u * 0.06, u * 0.06);
    ctx.beginPath();
    ctx.moveTo(cx - u * 0.16, cy + u * 0.1);
    ctx.lineTo(cx - u * 0.32, cy + u * 0.1);
    ctx.lineTo(cx - u * 0.32, cy - u * 0.2);
    ctx.stroke();
    for (let i = 0; i < 4; i++) rect(cx - u * 0.12, cy - u * 0.08 + i * u * 0.06, u * 0.24, u * 0.02);
    label(ctx, 'ПАРОВОЙ КОТЁЛ', cx, h * 0.92, w * 0.8, h * 0.07, p.text);
  } else if (variant === 5) {
    ctx.beginPath();
    ctx.moveTo(cx - u * 0.14, cy + u * 0.3);
    ctx.lineTo(cx - u * 0.08, cy - u * 0.2);
    ctx.lineTo(cx + u * 0.08, cy - u * 0.2);
    ctx.lineTo(cx + u * 0.14, cy + u * 0.3);
    ctx.closePath();
    ctx.stroke();
    circle(cx, cy - u * 0.26, u * 0.09);
    ctx.beginPath();
    ctx.moveTo(cx, cy - u * 0.35);
    ctx.lineTo(cx, cy - u * 0.42);
    ctx.stroke();
    for (let i = 0; i < 3; i++) rect(cx - u * 0.1 + i * u * 0.02, cy - u * 0.08 + i * u * 0.12, u * 0.2 - i * u * 0.04, u * 0.03);
    dim(cx + u * 0.24, cy - u * 0.42, cx + u * 0.24, cy + u * 0.3);
    label(ctx, 'БАШНЯ «ЗЕНИТ»', cx, h * 0.92, w * 0.8, h * 0.07, p.text);
  } else {
    rect(cx - u * 0.3, cy - u * 0.12, u * 0.26, u * 0.2);
    rect(cx - u * 0.26, cy - u * 0.08, u * 0.18, u * 0.08);
    circle(cx + u * 0.16, cy, u * 0.17);
    circle(cx + u * 0.16, cy, u * 0.05);
    ctx.beginPath();
    ctx.moveTo(cx - u * 0.08, cy);
    ctx.lineTo(cx + u * 0.16, cy - u * 0.1);
    ctx.moveTo(cx - u * 0.17, cy + u * 0.08);
    ctx.lineTo(cx - u * 0.17, cy + u * 0.22);
    ctx.stroke();
    gearPath(ctx, cx - u * 0.17, cy - u * 0.24, u * 0.07, 8);
    ctx.stroke();
    dim(cx - u * 0.3, cy + u * 0.3, cx + u * 0.33, cy + u * 0.3);
    label(ctx, title || 'ЧЕРТЁЖ № 7 · ПАРОВОЙ ДВИГАТЕЛЬ', cx, h * 0.92, w * 0.84, h * 0.065, p.text);
  }
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = p.acc;
  ctx.lineWidth = Math.max(1, u * 0.004);
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(w * 0.06, h * (0.2 + i * 0.1));
    ctx.lineTo(w * 0.94, h * (0.2 + i * 0.1));
    ctx.stroke();
  }
  ctx.restore();
  if (variant !== 0) label(ctx, title || '', cx, h * 0.08, w * 0.8, h * 0.06, p.acc);
}

function drawArt(ctx, w, h, kind, mode) {
  const p = artPalette(mode);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, p.bg2);
  g.addColorStop(1, p.bg);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (kind === 0) artGuild(ctx, w, h, p);
  else if (kind === 1) artWanted(ctx, w, h, p);
  else if (kind === 2) artMechanism(ctx, w, h, p, 0, 'ЧЕРТЁЖ № 7 · ПАРОВОЙ ДВИГАТЕЛЬ');
  else if (kind === 3) artPortrait(ctx, w, h, p);
  else if (kind === 4) artLandscape(ctx, w, h, p, mode);
  else artPlaybill(ctx, w, h, p);
  if (mode === 'paint') {
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = '#0b0806';
    ctx.lineWidth = Math.max(4, Math.min(w, h) * 0.05);
    ctx.strokeRect(0, 0, w, h);
    ctx.restore();
  } else if (mode === 'blueprint') {
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = Math.max(1, Math.min(w, h) * 0.004);
    ctx.strokeRect(w * 0.03, h * 0.03, w * 0.94, h * 0.94);
    ctx.restore();
  } else {
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = p.acc;
    ctx.lineWidth = Math.max(2, Math.min(w, h) * 0.012);
    ctx.strokeRect(w * 0.03, h * 0.025, w * 0.94, h * 0.95);
    ctx.restore();
  }
}

function drawBlueprint(ctx, w, h, kind) {
  drawArt(ctx, w, h, 2, 'blueprint');
  if (kind !== 0) {
    const p = artPalette('blueprint');
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, p.bg2);
    g.addColorStop(1, p.bg);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    artMechanism(ctx, w, h, p, kind, '');
  }
}

function drawSign(ctx, w, h, text, style) {
  const pal = style === 'wood' ? ['#3d2715', '#6b4526', '#ecc56c'] : style === 'iron' ? ['#16191c', '#2e343a', '#dba544'] : ['#7d571d', '#c99c46', '#231405'];
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, pal[1]);
  g.addColorStop(1, pal[0]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = pal[2];
  ctx.lineWidth = Math.max(2, h * 0.035);
  ctx.strokeRect(h * 0.09, h * 0.09, w - h * 0.18, h - h * 0.18);
  ctx.fillStyle = pal[2];
  for (const sx of [0.045, 0.955]) {
    for (const sy of [0.2, 0.8]) {
      ctx.beginPath();
      ctx.arc(w * sx, h * sy, h * 0.03, 0, TAU);
      ctx.fill();
    }
  }
  label(ctx, text, w / 2, h * 0.52, w - h * 0.6, h * 0.52, pal[2]);
}

function drawBanner(ctx, w, h, color, trim) {
  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, color);
  g.addColorStop(0.5, trim);
  g.addColorStop(1, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = '#000000';
  for (let i = 0; i < 6; i++) ctx.fillRect(0, h * (0.1 + i * 0.16), w, h * 0.012);
  ctx.restore();
  ctx.strokeStyle = trim;
  ctx.lineWidth = Math.max(3, w * 0.03);
  ctx.strokeRect(w * 0.06, h * 0.03, w * 0.88, h * 0.9);
  const cx = w / 2;
  const cy = h * 0.3;
  const r = w * 0.3;
  ctx.fillStyle = trim;
  gearPath(ctx, cx, cy, r, 12);
  ctx.fill();
  ctx.fillStyle = color;
  gearPath(ctx, cx, cy, r * 0.62, 10);
  ctx.fill();
  ctx.fillStyle = trim;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.3, 0, TAU);
  ctx.fill();
  label(ctx, 'ГИЛЬДИЯ', cx, h * 0.52, w * 0.8, w * 0.2, trim);
  label(ctx, 'ЧАСОВЩИКОВ', cx, h * 0.6, w * 0.82, w * 0.15, trim);
  label(ctx, '1889', cx, h * 0.72, w * 0.5, w * 0.16, trim);
}

function lamp_wall(P, o = {}) {
  const g = P.geom;
  const { bevelBox, cyl, tube, xf } = g;
  const color = o.color === undefined ? 0xffc878 : o.color;
  const intensity = o.intensity === undefined ? 30 : o.intensity;
  const distance = o.distance === undefined ? 10 : o.distance;
  const a = asm(P);
  a.add('brass', xf(bevelBox(0.17, 0.32, 0.03, 0.012, 1, 1), { p: [0, 0, 0.015] }));
  a.add('brass_dark', studs(g, [[-0.06, 0.13, 0.03], [0.06, 0.13, 0.03], [-0.06, -0.13, 0.03], [0.06, -0.13, 0.03]], 0.011));
  a.add('brass_dark', xf(cyl(0.035, 0.05, 0.05, 8), { p: [0, 0.03, 0.05], r: [HALF, 0, 0] }));
  a.add('brass', tube([[0, 0.03, 0.06], [0, 0.17, 0.18], [0, 0.14, 0.31]], 0.014, 5));
  a.add('brass_dark', xf(cyl(0.03, 0.03, 0.03, 8), { p: [0, 0.125, 0.31] }));
  put(a, place(g, lantern(g, 0.1, 0.2, 'glow_lamp', 'brass'), 0, 0.11, 0.31));
  a.group.userData.lights = [light(0, -0.05, 0.31, color, intensity, distance, 0.12)];
  return a.done();
}

function lamp_hanging(P, o = {}) {
  const g = P.geom;
  const { cyl, cone, sphere, torus, xf } = g;
  const len = o.len === undefined ? 1.2 : o.len;
  const intensity = o.intensity === undefined ? 40 : o.intensity;
  const distance = o.distance === undefined ? 12 : o.distance;
  const a = asm(P);
  a.add('brass', xf(cyl(0.07, 0.05, 0.04, 10), { p: [0, -0.02, 0] }));
  a.add('brass_dark', xf(cyl(0.012, 0.012, len, 6), { p: [0, -0.04 - len / 2, 0] }));
  a.add('brass', xf(sphere(0.03, 6, 4), { p: [0, -0.04 - len * 0.5, 0] }));
  const y = -0.04 - len;
  a.add('brass_dark', xf(cone(0.3, 0.16, 12), { p: [0, y - 0.08, 0] }));
  a.add('brass', ringFlat(g, 0.3, 0.012, 4, 14).translate(0, y - 0.16, 0));
  a.add('glow_lamp', xf(sphere(0.11, 10, 8), { p: [0, y - 0.24, 0] }));
  a.add('brass', xf(torus(0.115, 0.008, 4, 12), { p: [0, y - 0.24, 0] }));
  a.add('brass', xf(cyl(0.04, 0.02, 0.05, 8), { p: [0, y - 0.37, 0] }));
  a.group.userData.lights = [light(0, y - 0.26, 0, 0xffc878, intensity, distance, 0.1)];
  return a.done();
}

function lamp_post(P, o = {}) {
  const g = P.geom;
  const { cyl, sphere, lathe, xf } = g;
  const h = o.h === undefined ? 3.6 : o.h;
  const intensity = o.intensity === undefined ? 60 : o.intensity;
  const distance = o.distance === undefined ? 16 : o.distance;
  const a = asm(P);
  a.add('iron', lathe([[0.24, 0], [0.24, 0.07], [0.17, 0.12], [0.15, 0.38], [0.11, 0.46], [0.1, 0.55]], 12));
  const sh = h - 0.95;
  a.add('iron', xf(cyl(0.065, 0.09, sh, 10), { p: [0, 0.5 + sh / 2, 0] }));
  a.add('brass', ringFlat(g, 0.1, 0.022, 5, 12).translate(0, 0.62, 0));
  a.add('brass', ringFlat(g, 0.085, 0.02, 5, 12).translate(0, h - 0.75, 0));
  a.add('iron', xf(cyl(0.016, 0.016, 0.6, 6), { p: [0, h - 0.6, 0], r: [0, 0, HALF] }));
  a.add('brass', xf(sphere(0.03, 6, 4), { p: [-0.3, h - 0.6, 0] }), xf(sphere(0.03, 6, 4), { p: [0.3, h - 0.6, 0] }));
  a.add('brass_dark', xf(cyl(0.1, 0.06, 0.08, 8), { p: [0, h - 0.42, 0] }));
  put(a, place(g, lantern(g, 0.17, 0.34, 'glow_lamp', 'brass'), 0, h - 0.38, 0));
  a.group.userData.lights = [light(0, h - 0.62, 0, 0xffc878, intensity, distance, 0.1)];
  a.group.userData.colliders = [aabb(-0.2, 0, -0.2, 0.2, h, 0.2, 'metal')];
  return a.done();
}

function lamp_desk(P) {
  const g = P.geom;
  const { cyl, cone, sphere, tube, xf } = g;
  const a = asm(P);
  a.add('brass', xf(cyl(0.09, 0.11, 0.03, 14), { p: [0, 0.015, 0] }));
  a.add('brass_dark', xf(cyl(0.02, 0.03, 0.03, 8), { p: [0, 0.045, 0] }));
  a.add('brass', tube([[0, 0.05, 0], [0, 0.22, -0.05], [0, 0.36, 0.03]], 0.012, 5));
  a.add('copper_oxidized', xf(cyl(0.05, 0.15, 0.11, 12), { p: [0, 0.37, 0.03], r: [0.25, 0, 0] }));
  a.add('brass', xf(cyl(0.052, 0.052, 0.012, 10), { p: [0, 0.425, 0.016], r: [0.25, 0, 0] }));
  a.add('glow_lamp', xf(sphere(0.04, 8, 6), { p: [0, 0.33, 0.035] }));
  a.add('brass_dark', xf(cone(0.02, 0.04, 6), { p: [0, 0.455, 0.01] }));
  a.group.userData.lights = [light(0, 0.3, 0.05, 0xffc878, 14, 5, 0.08)];
  return a.done();
}

function lamp_aether(P, o = {}) {
  const g = P.geom;
  const { cyl, cone, sphere, lathe, xf } = g;
  const h = o.h === undefined ? 2.4 : o.h;
  const intensity = o.intensity === undefined ? 35 : o.intensity;
  const distance = o.distance === undefined ? 12 : o.distance;
  const a = asm(P);
  a.add('iron', lathe([[0.3, 0], [0.3, 0.05], [0.22, 0.1], [0.13, 0.17], [0.1, 0.25]], 12));
  const colH = h * 0.5;
  a.add('copper', xf(cyl(0.06, 0.08, colH, 10), { p: [0, 0.22 + colH / 2, 0] }));
  for (let i = 0; i < 3; i++) a.add('brass', ringFlat(g, 0.085, 0.014, 4, 12).translate(0, 0.4 + i * colH * 0.26, 0));
  const tubeH = h * 0.3;
  const y0 = 0.22 + colH;
  a.add('brass', xf(cyl(0.13, 0.09, 0.07, 12), { p: [0, y0 + 0.035, 0] }));
  a.add('glass', xf(cyl(0.11, 0.11, tubeH, 12), { p: [0, y0 + 0.07 + tubeH / 2, 0] }));
  a.add('glow_aether', xf(cyl(0.05, 0.05, tubeH - 0.04, 8), { p: [0, y0 + 0.07 + tubeH / 2, 0] }));
  a.add('brass', ringFlat(g, 0.118, 0.02, 5, 14).translate(0, y0 + 0.07, 0));
  a.add('brass', ringFlat(g, 0.118, 0.02, 5, 14).translate(0, y0 + 0.07 + tubeH, 0));
  const y1 = y0 + 0.07 + tubeH;
  a.add('brass_dark', xf(cone(0.15, 0.18, 12), { p: [0, y1 + 0.09, 0] }));
  a.add('glow_aether', xf(sphere(0.04, 8, 6), { p: [0, y1 + 0.2, 0] }));
  a.group.userData.lights = [light(0, y0 + 0.07 + tubeH / 2, 0, 0x5fe8ff, intensity, distance, 0.05)];
  a.group.userData.colliders = [aabb(-0.25, 0, -0.25, 0.25, h, 0.25, 'metal')];
  return a.done();
}

function chandelier(P, o = {}) {
  const g = P.geom;
  const { cyl, sphere, lathe, tube, torus, xf } = g;
  const r = o.r === undefined ? 0.8 : o.r;
  const arms = Math.max(3, Math.round(o.arms === undefined ? 6 : o.arms));
  const a = asm(P);
  a.add('brass', xf(cyl(0.09, 0.06, 0.05, 10), { p: [0, -0.025, 0] }));
  a.add('brass_dark', xf(cyl(0.014, 0.014, 0.55, 6), { p: [0, -0.3, 0] }));
  a.add('brass', lathe([[0.02, -0.92], [0.1, -0.86], [0.13, -0.78], [0.06, -0.7], [0.09, -0.62], [0.05, -0.56], [0.02, -0.55]], 12));
  a.add('brass_polished', xf(sphere(0.05, 8, 6), { p: [0, -0.95, 0] }));
  a.add('brass', ringFlat(g, r * 0.55, 0.014, 4, 20).translate(0, -0.72, 0));
  for (let i = 0; i < arms; i++) {
    const an = (i / arms) * TAU;
    const c = Math.cos(an);
    const s = Math.sin(an);
    a.add('brass', tube([[c * 0.08, -0.66, s * 0.08], [c * r * 0.5, -0.8, s * r * 0.5], [c * r * 0.9, -0.66, s * r * 0.9], [c * r, -0.52, s * r]], 0.014, 5));
    a.add('brass_polished', xf(cyl(0.055, 0.03, 0.04, 8), { p: [c * r, -0.5, s * r] }));
    a.add('parchment', xf(cyl(0.018, 0.02, 0.13, 6), { p: [c * r, -0.415, s * r] }));
    a.add('glow_ember', xf(sphere(0.017, 6, 5), { p: [c * r, -0.33, s * r], s: [1, 1.8, 1] }));
    a.add('brass', xf(torus(0.03, 0.006, 4, 8), { p: [c * r * 0.5, -0.73, s * r * 0.5], r: [0, -an + HALF, 0] }));
  }
  a.group.userData.lights = [light(0, -0.5, 0, 0xffc878, 40, 12, 0.2)];
  return a.done();
}

function searchlight(P, o = {}) {
  const g = P.geom;
  const { box, cyl, cone, sphere, lathe, torus, xf } = g;
  const range = o.range === undefined ? 30 : o.range;
  const a = asm(P);
  a.add('iron', lathe([[0.36, 0], [0.36, 0.08], [0.26, 0.14], [0.17, 0.5], [0.14, 0.58]], 12));
  a.add('iron', xf(cyl(0.09, 0.12, 0.5, 10), { p: [0, 0.82, 0] }));
  a.add('brass', ringFlat(g, 0.13, 0.02, 5, 12).translate(0, 0.6, 0));
  a.add('iron', xf(box(0.7, 0.05, 0.12), { p: [0, 1.09, 0] }));
  a.add('iron', xf(box(0.05, 0.42, 0.1), { p: [-0.33, 1.3, 0] }), xf(box(0.05, 0.42, 0.1), { p: [0.33, 1.3, 0] }));
  a.add('brass', xf(cyl(0.03, 0.03, 0.74, 8), { p: [0, 1.42, 0], r: [0, 0, HALF] }));
  const d = dyn(P, [0, 1.42, 0]);
  d.add('brass_dark', xf(cyl(0.26, 0.3, 0.6, 16), { r: [HALF, 0, 0] }));
  d.add('iron', xf(sphere(0.29, 12, 6), { p: [0, 0, -0.3], s: [1, 1, 0.5] }));
  d.add('brass', xf(torus(0.3, 0.022, 5, 16), { p: [0, 0, 0.3] }));
  d.add('brass', xf(torus(0.275, 0.016, 4, 16), { p: [0, 0, 0.05] }));
  d.add('brass', xf(torus(0.285, 0.016, 4, 16), { p: [0, 0, -0.14] }));
  d.add('glow_lamp', xf(cyl(0.25, 0.25, 0.02, 16), { p: [0, 0, 0.305], r: [HALF, 0, 0] }));
  d.add('brass_polished', xf(cyl(0.05, 0.05, 0.06, 8), { p: [0, 0, -0.44], r: [HALF, 0, 0] }));
  d.add('iron', xf(box(0.03, 0.03, 0.2), { p: [0.2, 0.2, -0.42] }), xf(box(0.03, 0.03, 0.2), { p: [-0.2, 0.2, -0.42] }));
  d.add(beamMat(P), xf(cone(range * 0.045, range, 12), { r: [-HALF, 0, 0], p: [0, 0, 0.32 + range / 2] }));
  a.group.add(d.group);
  a.group.userData.animate = (t) => {
    d.group.rotation.y = Math.sin(t * 0.35) * 1.2;
    d.group.rotation.x = -0.12 + Math.sin(t * 0.23) * 0.06;
  };
  a.group.userData.lights = [light(0, 1.42, 0.5, 0xffe2b0, 80, 20, 0.04)];
  a.group.userData.colliders = [aabb(-0.36, 0, -0.36, 0.36, 1.85, 0.36, 'metal')];
  return a.done();
}

function candle(P) {
  const g = P.geom;
  const { box, cyl, sphere, lathe, torus, xf } = g;
  const a = asm(P);
  a.add('brass', lathe([[0.07, 0], [0.075, 0.012], [0.05, 0.02], [0.022, 0.026]], 10));
  a.add('brass_polished', xf(torus(0.02, 0.004, 4, 8), { p: [0.085, 0.02, 0], r: [0, 0, 0] }));
  a.add('parchment', xf(cyl(0.018, 0.021, 0.11, 8), { p: [0, 0.08, 0] }));
  a.add('black', xf(box(0.004, 0.014, 0.004), { p: [0, 0.141, 0] }));
  a.add('glow_ember', xf(sphere(0.014, 6, 5), { p: [0, 0.158, 0], s: [1, 1.7, 1] }));
  a.group.userData.lights = [light(0, 0.17, 0, 0xffc878, 8, 4, 0.35)];
  return a.done();
}

function brazier(P) {
  const g = P.geom;
  const { cyl, sphere, lathe, segTube, xf } = g;
  const a = asm(P);
  for (let i = 0; i < 3; i++) {
    const an = (i / 3) * TAU + 0.3;
    const c = Math.cos(an);
    const s = Math.sin(an);
    a.add('iron', segTube([c * 0.3, 0, s * 0.3], [c * 0.13, 0.58, s * 0.13], 0.022, 6));
    a.add('iron', segTube([c * 0.2, 0.3, s * 0.2], [0, 0.3, 0], 0.012, 5));
  }
  a.add('iron', ringFlat(g, 0.2, 0.012, 4, 14).translate(0, 0.3, 0));
  const bowl = [[0.08, 0.5], [0.3, 0.58], [0.42, 0.76], [0.44, 0.88], [0.4, 0.88], [0.36, 0.78], [0.06, 0.64]];
  const bs = doubleLathe(g, bowl, 14);
  a.add('iron', bs[0], bs[1]);
  a.add('brass', ringFlat(g, 0.44, 0.022, 5, 16).translate(0, 0.88, 0));
  const rnd = mulberry32(21);
  for (let i = 0; i < 7; i++) {
    const an = (i / 7) * TAU;
    const rr = 0.1 + rnd() * 0.2;
    a.add('coal', xf(sphere(0.07 + rnd() * 0.03, 6, 4), { p: [Math.cos(an) * rr, 0.8 + rnd() * 0.04, Math.sin(an) * rr], s: [1, 0.7, 1] }));
  }
  for (let i = 0; i < 4; i++) {
    const an = (i / 4) * TAU + 0.6;
    a.add('glow_ember', xf(sphere(0.06, 6, 4), { p: [Math.cos(an) * 0.12, 0.84, Math.sin(an) * 0.12], s: [1, 0.6, 1] }));
  }
  a.group.userData.lights = [light(0, 1.05, 0, 0xff8a3a, 45, 10, 0.4)];
  a.group.userData.emitters = [emitter('embers', [0, 0.92, 0], [0, 1, 0], 0.6, 0.35), emitter('smoke', [0, 1.15, 0], [0, 1, 0], 0.4, 0.2)];
  a.group.userData.colliders = [aabb(-0.42, 0, -0.42, 0.42, 0.9, 0.42, 'metal')];
  return a.done();
}

export const PROPS_STRUCT = {
  ...PROPS_ARCH,
  ...PROPS_DECOR,
  lamp_wall,
  lamp_hanging,
  lamp_post,
  lamp_desk,
  lamp_aether,
  chandelier,
  searchlight,
  candle,
  brazier,
};
