import * as THREE from 'three';

export const T = (g, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => g.xf(geo, { p: [x, y, z], r: [rx, ry, rz], s });

export function builder(P) {
  const g = P.geom;
  const parts = new Map();
  const ud = { colliders: [], lights: [], emitters: [], sounds: [] };
  const api = {
    g,
    ud,
    add(mat, ...geos) {
      let l = parts.get(mat);
      if (!l) parts.set(mat, (l = []));
      for (const x of geos) if (x) l.push(x);
      return api;
    },
    dyn(fn) {
      fn(api);
      return api;
    },
    col(x0, y0, z0, x1, y1, z1, surface) {
      ud.colliders.push({ min: [Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)], max: [Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)], surface: surface || 'wood' });
      return api;
    },
    light(x, y, z, color = 0xffc878, intensity = 30, distance = 10, flicker = 0.1) {
      ud.lights.push({ pos: [x, y, z], color, intensity, distance, flicker });
      return api;
    },
    emit(type, pos, dir, rate = 1, spread = 0.3) {
      ud.emitters.push({ type, pos, dir, rate, spread });
      return api;
    },
    sound(name, pos, volume = 0.4) {
      ud.sounds.push({ name, pos, volume });
      return api;
    },
    anim(fn) {
      ud.animate = fn;
      return api;
    },
    mesh(mat, geo, dynamic = true) {
      const m = typeof mat === 'string' ? P.mats.get(mat) : mat;
      const mesh = new THREE.Mesh(geo, m);
      mesh.userData.dynamic = dynamic;
      mesh.castShadow = !(typeof mat === 'string' ? mat.startsWith('glow') || mat === 'glass' : m.transparent || m.emissiveIntensity > 1);
      return mesh;
    },
    done() {
      const group = new THREE.Group();
      for (const [mat, list] of parts) {
        if (!list.length) continue;
        const isStr = typeof mat === 'string';
        const m = isStr ? P.mats.get(mat) : mat;
        const geo = g.merge(list);
        if (isStr) g.boxUV(geo, (m.userData && m.userData.tile) || 1);
        const mesh = new THREE.Mesh(geo, m);
        mesh.castShadow = !(isStr ? mat.startsWith('glow') || mat === 'glass' : m.transparent || m.emissiveIntensity > 1);
        mesh.receiveShadow = true;
        group.add(mesh);
      }
      Object.assign(group.userData, ud);
      for (const o of ud._dyn || []) group.add(o);
      return group;
    },
  };
  return api;
}

const cache = new Map();
export function canvasMaterial(key, w, h, draw, opts = {}) {
  const k = `${key}|${w}x${h}`;
  let m = cache.get(k);
  if (m) return m;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  m = new THREE.MeshStandardMaterial({ map: tex, roughness: opts.roughness ?? 0.75, metalness: opts.metalness ?? 0.05, emissive: opts.emissive ?? 0x000000, emissiveMap: opts.emissive ? tex : null, emissiveIntensity: opts.emissiveIntensity ?? 1 });
  m.userData = { tile: 1, surface: 'wood' };
  cache.set(k, m);
  return m;
}

export const SERIF = "Georgia, 'Times New Roman', serif";

function legs(b, g, mat, w, d, h, t = 0.07, y0 = 0) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(mat, T(g, g.bevelBox(t, h, t, 0.01), sx * (w / 2 - t), y0 + h / 2, sz * (d / 2 - t)));
}

function crateParts(g, s, mat, iron = 'iron') {
  const t = s * 0.09;
  const c = s / 2;
  const out = [[mat, g.box(s - t, s - t, s - t)]];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) out.push([mat, T(g, g.box(t, s, t), sx * (c - t / 2), 0, sz * (c - t / 2))]);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) out.push([mat, T(g, g.box(s, t, t), 0, sy * (c - t / 2), sx * (c - t / 2))]);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) out.push([mat, T(g, g.box(t, t, s), sx * (c - t / 2), sy * (c - t / 2), 0)]);
  const k = c - t * 0.55;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) out.push([iron, T(g, g.bevelBox(t * 1.5, t * 1.5, t * 1.5, 0.008), sx * k, sy * k, sz * k)]);
  return out;
}

export const PROPS_ARCH = {
  pillar(P, o = {}) {
    const { g } = builder(P);
    const b = builder(P);
    const h = o.h ?? 4;
    const r = o.r ?? 0.3;
    const m = o.mat || 'stone_smooth';
    b.add(m, T(g, o.square ? g.bevelBox(r * 2, h, r * 2, 0.03) : g.cyl(r * 0.9, r, h, 14), 0, h / 2, 0));
    b.add(m, T(g, g.bevelBox(r * 2.7, 0.24, r * 2.7, 0.03), 0, 0.12, 0), T(g, g.bevelBox(r * 2.7, 0.22, r * 2.7, 0.03), 0, h - 0.11, 0));
    b.col(-r, 0, -r, r, h, r, 'stone');
    return b.done();
  },
  beam(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const len = o.len ?? 6;
    const ax = o.axis === 'z';
    b.add(o.mat || 'wood_dark', T(g, g.bevelBox(ax ? 0.24 : len, 0.28, ax ? len : 0.24, 0.02), 0, -0.14, 0));
    return b.done();
  },
  truss(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const len = o.len ?? 8;
    const h = o.h ?? 1.2;
    const n = Math.max(2, Math.round(len / 1.2));
    b.add('iron', T(g, g.box(len, 0.1, 0.1), 0, 0.05, 0), T(g, g.box(len, 0.1, 0.1), 0, h, 0));
    const seg = len / n;
    const dl = Math.hypot(seg, h);
    const ang = Math.atan2(h, seg);
    for (let i = 0; i < n; i++) {
      const x = -len / 2 + seg * (i + 0.5);
      b.add('iron', T(g, g.box(dl, 0.07, 0.07), x, h / 2, 0, 0, 0, i % 2 ? -ang : ang));
      b.add('iron', T(g, g.box(0.07, h, 0.07), -len / 2 + seg * i, h / 2, 0));
    }
    b.add('iron', T(g, g.box(0.07, h, 0.07), len / 2, h / 2, 0));
    return b.done();
  },
  railing(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const len = o.len ?? 3;
    const h = o.h ?? 1.05;
    const m = o.mat || 'iron';
    const n = Math.max(1, Math.round(len / 1.2));
    b.add(m, T(g, g.box(len, 0.06, 0.06), 0, h, 0), T(g, g.box(len, 0.04, 0.04), 0, h * 0.5, 0), T(g, g.box(len, 0.04, 0.04), 0, 0.12, 0));
    for (let i = 0; i <= n; i++) b.add(m, T(g, g.box(0.05, h, 0.05), -len / 2 + (len * i) / n, h / 2, 0), T(g, g.sphere(0.05, 8, 6), -len / 2 + (len * i) / n, h + 0.04, 0));
    b.col(-len / 2, 0, -0.05, len / 2, h + 0.05, 0.05, 'metal');
    return b.done();
  },
  fence(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const len = o.len ?? 4;
    const h = o.h ?? 1.6;
    const n = Math.max(2, Math.round(len / 0.22));
    b.add('iron', T(g, g.box(len, 0.05, 0.04), 0, h * 0.82, 0), T(g, g.box(len, 0.05, 0.04), 0, 0.2, 0));
    for (let i = 0; i <= n; i++) {
      const x = -len / 2 + (len * i) / n;
      b.add('iron', T(g, g.box(0.035, h, 0.035), x, h / 2, 0), T(g, g.cone(0.04, 0.14, 6), x, h + 0.07, 0));
    }
    for (const sx of [-1, 1]) b.add('iron', T(g, g.bevelBox(0.1, h + 0.2, 0.1, 0.01), sx * (len / 2), (h + 0.2) / 2, 0), T(g, g.sphere(0.08, 8, 6), sx * (len / 2), h + 0.26, 0));
    b.col(-len / 2, 0, -0.06, len / 2, h + 0.2, 0.06, 'metal');
    return b.done();
  },
  gate_arch(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const w = o.w ?? 3;
    const h = o.h ?? 3.4;
    const m = o.mat || 'stone_smooth';
    const f = 0.45;
    b.add(m, T(g, g.arch({ w, h, depth: 0.7, frame: f, round: true }), 0, 0, 0));
    for (const sx of [-1, 1]) {
      b.add(m, T(g, g.bevelBox(f + 0.3, 0.4, 0.9, 0.03), sx * (w / 2 + f / 2), 0.2, 0), T(g, g.bevelBox(f + 0.2, 0.3, 0.85, 0.03), sx * (w / 2 + f / 2), h - w / 2, 0));
      b.col(sx * (w / 2 + f / 2) - f / 2 - 0.1, 0, -0.4, sx * (w / 2 + f / 2) + f / 2 + 0.1, h, 0.4, 'stone');
    }
    return b.done();
  },
  catwalk(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const len = o.len ?? 6;
    const w = o.w ?? 1.4;
    b.add('iron', T(g, g.box(len, 0.06, w), 0, -0.03, 0));
    const n = Math.max(2, Math.round(len / 0.5));
    for (let i = 0; i < n; i++) b.add('steel_dark', T(g, g.box(0.06, 0.07, w), -len / 2 + (len * (i + 0.5)) / n, -0.03, 0));
    for (const sx of [-1, 1]) b.add('iron', T(g, g.box(len, 0.14, 0.06), 0, -0.12, sx * (w / 2 - 0.03)));
    const rail = o.rail === 'none' ? [] : o.rail === 'one' ? [-1] : [-1, 1];
    for (const sz of rail) {
      b.add('iron', T(g, g.box(len, 0.05, 0.05), 0, 1.0, sz * (w / 2 - 0.03)), T(g, g.box(len, 0.04, 0.04), 0, 0.5, sz * (w / 2 - 0.03)));
      const pn = Math.max(2, Math.round(len / 1.5));
      for (let i = 0; i <= pn; i++) b.add('iron', T(g, g.box(0.05, 1.0, 0.05), -len / 2 + (len * i) / pn, 0.5, sz * (w / 2 - 0.03)));
      b.col(-len / 2, 0, sz * (w / 2 - 0.03) - 0.05, len / 2, 1.05, sz * (w / 2 - 0.03) + 0.05, 'metal');
    }
    b.col(-len / 2, -0.15, -w / 2, len / 2, 0, w / 2, 'metal');
    return b.done();
  },
  window(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const w = o.w ?? 1.4;
    const h = o.h ?? 1.8;
    const f = 0.08;
    b.add('wood_dark', T(g, g.box(w + f * 2, f, 0.14), 0, h / 2 + f / 2, 0), T(g, g.box(w + f * 2, f * 1.4, 0.2), 0, -h / 2 - f * 0.7, 0));
    for (const sx of [-1, 0, 1]) b.add('wood_dark', T(g, g.box(sx ? f : f * 0.6, h, 0.1), sx * (w / 2), 0, 0));
    b.add('wood_dark', T(g, g.box(w, f * 0.6, 0.08), 0, 0, 0));
    b.add(o.lit ? 'glow_lamp' : 'glass', T(g, g.box(w, h, 0.02), 0, 0, 0));
    if (o.lit) b.light(0, 0, 0.4, 0xffc878, 14, 7, 0.05);
    b.col(-w / 2, -h / 2, -0.05, w / 2, h / 2, 0.05, 'glass');
    return b.done();
  },
  door_frame(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    b.add(o.mat || 'wood_dark', T(g, g.arch({ w: o.w ?? 1.4, h: o.h ?? 2.4, depth: 0.16, frame: 0.14, round: !!o.round }), 0, 0, 0));
    return b.done();
  },
  chain(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const len = o.len ?? 3;
    const n = Math.max(2, Math.round(len / 0.16));
    for (let i = 0; i < n; i++) b.add('iron', T(g, g.torus(0.06, 0.016, 5, 8), 0, -0.08 - i * 0.13, 0, Math.PI / 2, (i % 2) * Math.PI * 0.5, 0));
    return b.done();
  },
  cable(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const a = o.a || [0, 0, 0];
    const c = o.b || [3, 0, 0];
    const sag = o.sag ?? 0.5;
    b.add('rubber', g.tube([a, [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2 - sag, (a[2] + c[2]) / 2], c], 0.02, 6));
    return b.done();
  },
  vent_fan(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const r = o.r ?? 0.6;
    b.add('iron', T(g, g.ringGeo(r + 0.08, r, 0.12, 20), 0, 0, 0.06), T(g, g.box(r * 2 + 0.3, 0.06, 0.04), 0, 0, 0.13), T(g, g.box(0.06, r * 2 + 0.3, 0.04), 0, 0, 0.13));
    const hub = new THREE.Group();
    hub.position.z = 0.06;
    hub.userData.dynamic = true;
    const blades = [];
    for (let i = 0; i < 5; i++) blades.push(T(g, g.box(r * 0.85, r * 0.3, 0.015), Math.cos((i / 5) * Math.PI * 2) * r * 0.48, Math.sin((i / 5) * Math.PI * 2) * r * 0.48, 0, 0.5, 0, (i / 5) * Math.PI * 2));
    blades.push(g.cyl(r * 0.14, r * 0.14, 0.08, 10));
    const geo = g.merge(blades);
    g.xf(geo, { r: [Math.PI / 2, 0, 0] });
    hub.add(b.mesh('steel_dark', geo));
    b.dyn(() => b.ud._hub = hub);
    b.anim((t) => {
      if (b.ud._hub) b.ud._hub.rotation.z = t * (o.speed ?? 2);
    });
    const grp = b.done();
    grp.add(hub);
    return grp;
  },
  grate(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const w = o.w ?? 1.2;
    const d = o.d ?? 0.8;
    b.add('iron', T(g, g.box(w, 0.03, 0.05), 0, 0.015, d / 2), T(g, g.box(w, 0.03, 0.05), 0, 0.015, -d / 2), T(g, g.box(0.05, 0.03, d), w / 2, 0.015, 0), T(g, g.box(0.05, 0.03, d), -w / 2, 0.015, 0));
    const n = Math.round(w / 0.09);
    for (let i = 1; i < n; i++) b.add('steel_dark', T(g, g.box(0.025, 0.02, d), -w / 2 + (w * i) / n, 0.012, 0));
    return b.done();
  },
  manhole(P) {
    const b = builder(P);
    const g = b.g;
    b.add('iron', T(g, g.cyl(0.42, 0.44, 0.04, 20), 0, 0.02, 0), T(g, g.ringGeo(0.5, 0.42, 0.03, 20), 0, 0.02, 0, Math.PI / 2));
    for (let i = 0; i < 5; i++) b.add('steel_dark', T(g, g.box(0.5, 0.012, 0.04), 0, 0.045, -0.2 + i * 0.1));
    b.emit('steam', [0, 0.05, 0], [0, 1, 0], 0.7, 0.35);
    return b.done();
  },
  awning(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const w = o.w ?? 2.4;
    const d = o.d ?? 1.2;
    const m = o.mat || 'fabric_red';
    b.add(m, T(g, g.box(w, 0.04, d), 0, -0.25, d / 2, 0.42));
    for (let i = 0; i <= 6; i++) b.add(m, T(g, g.box(w / 12, 0.05, d), -w / 2 + (w * i) / 6, -0.25, d / 2, 0.42));
    for (const sx of [-1, 1]) b.add('iron', T(g, g.box(0.04, 0.04, d * 1.08), sx * (w / 2 - 0.05), -0.5, d / 2, 0.42));
    return b.done();
  },
  sign(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const w = o.w ?? 1.6;
    const h = o.h ?? 0.5;
    const style = o.style || 'brass';
    const neon = style === 'neon';
    const mat = canvasMaterial(`sign|${o.text}|${style}`, 512, Math.max(64, Math.round((512 * h) / w)), (c, W, H) => {
      c.fillStyle = style === 'wood' ? '#3b2616' : neon ? '#120d08' : '#8a6a2e';
      c.fillRect(0, 0, W, H);
      c.strokeStyle = style === 'wood' ? '#c9a45c' : neon ? '#ffb347' : '#2a1c0a';
      c.lineWidth = Math.max(4, H * 0.06);
      c.strokeRect(c.lineWidth, c.lineWidth, W - c.lineWidth * 2, H - c.lineWidth * 2);
      c.fillStyle = neon ? '#ffd27a' : style === 'wood' ? '#e8d2a0' : '#1d1308';
      c.font = `bold ${Math.round(H * 0.52)}px ${SERIF}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(String(o.text || 'ГЕЛИОПОЛЬ'), W / 2, H / 2 + H * 0.03);
    }, { metalness: style === 'brass' ? 0.7 : 0.05, roughness: style === 'brass' ? 0.4 : 0.8, emissive: neon ? 0xffb347 : 0, emissiveIntensity: neon ? 1.6 : 0 });
    b.add(mat, T(g, g.quad(w, h), 0, 0, 0.03));
    b.add(neon ? 'iron' : style === 'wood' ? 'wood_dark' : 'brass', T(g, g.bevelBox(w + 0.08, h + 0.08, 0.05, 0.015), 0, 0, 0));
    if (neon) b.light(0, 0, 0.5, 0xffb347, 14, 7, 0.04);
    return b.done();
  },
  street_clock(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const h = o.h ?? 4;
    b.add('iron', T(g, g.cyl(0.07, 0.11, h, 12), 0, h / 2, 0), T(g, g.cyl(0.2, 0.26, 0.3, 12), 0, 0.15, 0), T(g, g.cyl(0.05, 0.05, 0.3, 8), 0, h - 0.1, 0));
    b.add('brass', T(g, g.cyl(0.42, 0.42, 0.16, 24), 0, h + 0.1, 0, Math.PI / 2));
    for (const sz of [-1, 1]) {
      b.add('parchment', T(g, g.cyl(0.37, 0.37, 0.02, 24), 0, h + 0.1, sz * 0.085, Math.PI / 2));
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        b.add('black', T(g, g.box(0.02, i % 3 ? 0.05 : 0.09, 0.01), Math.sin(a) * 0.31, h + 0.1 + Math.cos(a) * 0.31, sz * 0.1, 0, 0, -a));
      }
    }
    const hands = new THREE.Group();
    hands.position.set(0, h + 0.1, 0.11);
    hands.userData.dynamic = true;
    const hh = b.mesh('black', g.merge([T(g, g.box(0.03, 0.2, 0.01), 0, 0.1, 0)]));
    const mh = b.mesh('black', g.merge([T(g, g.box(0.02, 0.31, 0.01), 0, 0.155, 0.01)]));
    hands.add(hh, mh);
    b.dyn(() => {
      b.ud._hh = hh;
      b.ud._mh = mh;
    });
    b.anim((t) => {
      if (!b.ud._hh) return;
      b.ud._mh.rotation.z = -t * 0.05;
      b.ud._hh.rotation.z = -t * 0.05 / 12;
    });
    b.col(-0.15, 0, -0.15, 0.15, h, 0.15, 'metal');
    const grp = b.done();
    grp.add(hands);
    return grp;
  },
  table(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const w = o.w ?? 1.6;
    const d = o.d ?? 0.9;
    const h = o.h ?? 0.8;
    const m = o.mat || 'wood_dark';
    if (o.round) {
      const r = w / 2;
      b.add(m, T(g, g.cyl(r, r, 0.06, 24), 0, h - 0.03, 0), T(g, g.cyl(0.07, 0.1, h - 0.06, 12), 0, (h - 0.06) / 2, 0), T(g, g.cyl(r * 0.55, r * 0.6, 0.05, 16), 0, 0.03, 0));
      b.col(-r * 0.8, 0, -r * 0.8, r * 0.8, h, r * 0.8);
    } else {
      b.add(m, T(g, g.bevelBox(w, 0.06, d, 0.015), 0, h - 0.03, 0));
      legs(b, g, m, w, d, h - 0.06, 0.08);
      b.add(m, T(g, g.box(w - 0.2, 0.08, 0.03), 0, h - 0.12, d / 2 - 0.1), T(g, g.box(w - 0.2, 0.08, 0.03), 0, h - 0.12, -d / 2 + 0.1));
      b.col(-w / 2, 0, -d / 2, w / 2, h, d / 2);
    }
    return b.done();
  },
  chair(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const m = o.mat || 'wood_dark';
    legs(b, g, m, 0.44, 0.44, 0.45, 0.045);
    b.add(m, T(g, g.bevelBox(0.46, 0.04, 0.46, 0.01), 0, 0.46, 0));
    for (const sx of [-1, 1]) b.add(m, T(g, g.box(0.04, 0.52, 0.04), sx * 0.2, 0.73, -0.2, -0.08));
    b.add(m, T(g, g.bevelBox(0.44, 0.2, 0.03, 0.008), 0, 0.88, -0.22, -0.08), T(g, g.bevelBox(0.44, 0.1, 0.03, 0.008), 0, 0.68, -0.21, -0.08));
    b.add('fabric_dark', T(g, g.bevelBox(0.4, 0.035, 0.4, 0.012), 0, 0.495, 0));
    b.col(-0.23, 0, -0.23, 0.23, 0.5, 0.23);
    return b.done();
  },
  stool(P) {
    const b = builder(P);
    const g = b.g;
    b.add('wood_dark', T(g, g.cyl(0.18, 0.18, 0.04, 14), 0, 0.47, 0));
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      b.add('iron', T(g, g.cyl(0.018, 0.022, 0.47, 6), Math.cos(a) * 0.13, 0.23, Math.sin(a) * 0.13, Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12));
    }
    b.col(-0.17, 0, -0.17, 0.17, 0.5, 0.17);
    return b.done();
  },
  desk(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const w = o.w ?? 1.8;
    b.add('wood_dark', T(g, g.bevelBox(w, 0.06, 0.85, 0.015), 0, 0.77, 0), T(g, g.bevelBox(0.5, 0.66, 0.75, 0.012), -w / 2 + 0.3, 0.41, 0), T(g, g.bevelBox(0.5, 0.66, 0.75, 0.012), w / 2 - 0.3, 0.41, 0), T(g, g.box(w - 1.05, 0.5, 0.03), 0, 0.52, -0.36));
    for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) b.add('wood_panel', T(g, g.bevelBox(0.42, 0.17, 0.02, 0.006), sx * (w / 2 - 0.3), 0.2 + i * 0.2, 0.385), T(g, g.sphere(0.018, 8, 6), sx * (w / 2 - 0.3), 0.2 + i * 0.2, 0.41));
    b.add('parchment', T(g, g.box(0.3, 0.006, 0.22), 0.1, 0.805, 0.05, 0, 0.3), T(g, g.box(0.26, 0.006, 0.2), -0.25, 0.806, -0.1, 0, -0.2));
    b.add('brass', T(g, g.cyl(0.035, 0.045, 0.1, 10), 0.55, 0.85, -0.2), T(g, g.cyl(0.05, 0.05, 0.015, 10), 0.55, 0.808, -0.2));
    b.col(-w / 2, 0, -0.43, w / 2, 0.8, 0.43);
    return b.done();
  },
  workbench(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const w = o.w ?? 2.2;
    b.add('wood_rough', T(g, g.bevelBox(w, 0.1, 0.8, 0.012), 0, 0.85, 0));
    legs(b, g, 'wood_dark', w, 0.7, 0.8, 0.1);
    b.add('wood_dark', T(g, g.box(w - 0.2, 0.04, 0.6), 0, 0.25, 0), T(g, g.box(w - 0.2, 0.6, 0.03), 0, 0.55, -0.36));
    b.add('iron', T(g, g.bevelBox(0.18, 0.16, 0.22, 0.01), -w / 2 + 0.3, 0.98, 0.22), T(g, g.cyl(0.02, 0.02, 0.3, 8), -w / 2 + 0.3, 0.98, 0.22, 0, 0, Math.PI / 2), T(g, g.box(0.3, 0.03, 0.05), 0.3, 0.915, 0.1, 0, 0.5), T(g, g.box(0.24, 0.03, 0.04), 0.55, 0.915, -0.1, 0, -0.4));
    b.add('brass', T(g, g.gear({ r: 0.14, teeth: 10, thick: 0.03, hole: 0.03 }), 0.1, 0.915, -0.2, Math.PI / 2), T(g, g.gear({ r: 0.09, teeth: 8, thick: 0.03, hole: 0.02 }), 0.33, 0.915, -0.25, Math.PI / 2), T(g, g.cyl(0.05, 0.06, 0.12, 10), -0.2, 0.96, -0.2));
    b.col(-w / 2, 0, -0.4, w / 2, 0.9, 0.4);
    return b.done();
  },
  shelf(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const w = o.w ?? 1.6;
    const h = o.h ?? 2;
    const d = o.d ?? 0.4;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add('iron', T(g, g.box(0.04, h, 0.04), sx * (w / 2), h / 2, sz * (d / 2)));
    const n = Math.max(2, Math.round(h / 0.5));
    const rng = P.rng;
    const mats = ['wood_rough', 'iron_rusty', 'brass_dark', 'canvas', 'copper_oxidized'];
    for (let i = 0; i < n; i++) {
      const y = 0.12 + (i * (h - 0.2)) / (n - 1);
      b.add('steel_dark', T(g, g.box(w, 0.03, d), 0, y, 0));
      let x = -w / 2 + 0.15;
      while (x < w / 2 - 0.15) {
        const bw = 0.14 + rng.next() * 0.22;
        const bh = 0.12 + rng.next() * 0.24;
        if (rng.chance(0.8)) b.add(rng.pick(mats), T(g, g.bevelBox(bw, bh, d * 0.7, 0.008), x + bw / 2, y + 0.015 + bh / 2, 0));
        x += bw + 0.05 + rng.next() * 0.12;
      }
    }
    b.col(-w / 2, 0, -d / 2, w / 2, h, d / 2, 'metal');
    return b.done();
  },
  bookshelf(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const w = o.w ?? 1.6;
    const h = o.h ?? 2.4;
    const rng = P.rng;
    b.add('wood_dark', T(g, g.box(0.05, h, 0.36), -w / 2, h / 2, 0), T(g, g.box(0.05, h, 0.36), w / 2, h / 2, 0), T(g, g.box(w, h, 0.03), 0, h / 2, -0.17), T(g, g.box(w + 0.1, 0.08, 0.4), 0, h + 0.04, 0), T(g, g.box(w, 0.1, 0.36), 0, 0.05, 0));
    const n = Math.max(3, Math.round(h / 0.45));
    const cols = ['fabric_red', 'fabric_green', 'fabric_dark', 'leather', 'canvas', 'wood_panel'];
    for (let i = 0; i < n; i++) {
      const y = 0.1 + (i * (h - 0.15)) / n;
      b.add('wood_dark', T(g, g.box(w - 0.1, 0.03, 0.33), 0, y, 0.005));
      let x = -w / 2 + 0.06;
      while (x < w / 2 - 0.1) {
        const bw = 0.035 + rng.next() * 0.05;
        const bh = 0.24 + rng.next() * 0.12;
        if (rng.chance(0.9)) b.add(rng.pick(cols), T(g, g.box(bw, bh, 0.22 + rng.next() * 0.05), x + bw / 2, y + 0.015 + bh / 2, 0.02, 0, 0, rng.chance(0.1) ? 0.15 : 0));
        x += bw + 0.004;
      }
    }
    b.col(-w / 2, 0, -0.2, w / 2, h + 0.08, 0.2);
    return b.done();
  },
  cabinet(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const w = o.w ?? 1.2;
    const h = o.h ?? 1.9;
    b.add('wood_panel', T(g, g.bevelBox(w, h, 0.5, 0.012), 0, h / 2, 0), T(g, g.bevelBox(w + 0.08, 0.06, 0.56, 0.012), 0, h + 0.03, 0));
    for (const sx of [-1, 1]) {
      b.add('wood_dark', T(g, g.bevelBox(w / 2 - 0.05, h - 0.25, 0.02, 0.008), sx * (w / 4), h / 2 + 0.03, 0.255));
      b.add('brass', T(g, g.sphere(0.022, 8, 6), sx * 0.05, h / 2 + 0.03, 0.28));
    }
    b.col(-w / 2, 0, -0.25, w / 2, h + 0.06, 0.25);
    return b.done();
  },
  bed(P) {
    const b = builder(P);
    const g = b.g;
    b.add('wood_dark', T(g, g.bevelBox(1.1, 0.25, 2.1, 0.012), 0, 0.25, 0), T(g, g.bevelBox(1.16, 1.0, 0.08, 0.015), 0, 0.6, -1.05), T(g, g.bevelBox(1.16, 0.5, 0.08, 0.015), 0, 0.35, 1.05));
    b.add('canvas', T(g, g.bevelBox(1.0, 0.16, 1.95, 0.04), 0, 0.45, 0), T(g, g.bevelBox(0.7, 0.12, 0.4, 0.04), 0, 0.57, -0.75));
    b.add('fabric_red', T(g, g.bevelBox(1.04, 0.07, 1.2, 0.03), 0, 0.55, 0.35));
    b.col(-0.58, 0, -1.09, 0.58, 0.6, 1.09);
    return b.done();
  },
  cot(P) {
    const b = builder(P);
    const g = b.g;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add('iron', T(g, g.cyl(0.025, 0.025, 0.4, 6), sx * 0.4, 0.2, sz * 0.9));
    b.add('iron', T(g, g.box(0.86, 0.03, 1.86), 0, 0.38, 0));
    b.add('canvas', T(g, g.bevelBox(0.8, 0.08, 1.8, 0.03), 0, 0.43, 0), T(g, g.bevelBox(0.5, 0.09, 0.3, 0.03), 0, 0.5, -0.7));
    b.add('fabric_dark', T(g, g.bevelBox(0.82, 0.05, 1.0, 0.02), 0, 0.49, 0.35));
    b.col(-0.43, 0, -0.93, 0.43, 0.5, 0.93);
    return b.done();
  },
  sofa(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const w = o.w ?? 2;
    b.add('fabric_red', T(g, g.bevelBox(w, 0.3, 0.8, 0.06), 0, 0.33, 0), T(g, g.bevelBox(w, 0.6, 0.22, 0.07), 0, 0.72, -0.32), T(g, g.bevelBox(0.2, 0.42, 0.8, 0.06), -w / 2 + 0.1, 0.52, 0), T(g, g.bevelBox(0.2, 0.42, 0.8, 0.06), w / 2 - 0.1, 0.52, 0));
    const n = Math.max(2, Math.round(w / 0.7));
    for (let i = 0; i < n; i++) b.add('fabric_red', T(g, g.bevelBox((w - 0.5) / n - 0.03, 0.14, 0.6, 0.05), -w / 2 + 0.25 + ((w - 0.5) * (i + 0.5)) / n, 0.53, 0.06));
    b.add('wood_dark', T(g, g.bevelBox(w, 0.1, 0.82, 0.012), 0, 0.12, 0));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add('wood_dark', T(g, g.cyl(0.035, 0.025, 0.1, 8), sx * (w / 2 - 0.1), 0.05, sz * 0.32));
    b.col(-w / 2, 0, -0.43, w / 2, 0.9, 0.43, 'cloth');
    return b.done();
  },
  bench(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const w = o.w ?? 1.8;
    for (let i = 0; i < 4; i++) b.add('wood_planks', T(g, g.bevelBox(w, 0.035, 0.09, 0.008), 0, 0.45, -0.15 + i * 0.11));
    for (let i = 0; i < 3; i++) b.add('wood_planks', T(g, g.bevelBox(w, 0.09, 0.03, 0.008), 0, 0.62 + i * 0.12, -0.24, -0.15));
    for (const sx of [-1, 1]) b.add('iron', T(g, g.box(0.05, 0.45, 0.45), sx * (w / 2 - 0.15), 0.225, 0), T(g, g.box(0.05, 0.5, 0.05), sx * (w / 2 - 0.15), 0.68, -0.25, -0.15), T(g, g.box(0.05, 0.04, 0.5), sx * (w / 2 - 0.15), 0.6, -0.02));
    b.col(-w / 2, 0, -0.28, w / 2, 0.5, 0.25);
    return b.done();
  },
  crate(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const s = o.size ?? 1;
    const parts = crateParts(g, s, o.mat || 'wood_rough');
    const diag = (s - s * 0.18) * 1.38;
    b.add(o.mat || 'wood_rough', T(g, parts[0][1], 0, s / 2, 0), T(g, g.box(diag, s * 0.08, s * 0.045), 0, s / 2, s / 2 - s * 0.03, 0, 0, Math.PI / 4), T(g, g.box(diag, s * 0.08, s * 0.045), 0, s / 2, -s / 2 + s * 0.03, 0, 0, -Math.PI / 4));
    for (let i = 1; i < parts.length; i++) b.add(parts[i][0], T(g, parts[i][1], 0, s / 2, 0));
    b.col(-s / 2, 0, -s / 2, s / 2, s, s / 2);
    return b.done();
  },
  crate_stack(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const rng = P.rng;
    const n = o.n ?? 3;
    let x = 0;
    let z = 0;
    for (let i = 0; i < n; i++) {
      const s = 0.7 + rng.next() * 0.4;
      const ry = rng.range(-0.5, 0.5);
      if (i > 0 && i % 2 === 0) {
        x = (rng.next() - 0.5) * 0.5;
        z = (rng.next() - 0.5) * 0.5;
      }
      const parts = crateParts(g, s, 'wood_rough');
      for (const [m, geo] of parts) b.add(m, T(g, geo, x, s / 2 + (i > 1 ? 0.85 : 0), z, 0, ry));
      if (i < 2) b.col(x - s / 2, 0, z - s / 2, x + s / 2, s, z + s / 2);
      x += s * 0.95;
    }
    return b.done();
  },
  barrel(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const h = o.h ?? 1.1;
    const r = o.r ?? 0.4;
    const m = o.mat || 'wood_dark';
    b.add(m, T(g, g.lathe([[r * 0.82, 0], [r * 0.96, h * 0.25], [r, h * 0.5], [r * 0.96, h * 0.75], [r * 0.82, h]], 16), 0, 0, 0));
    b.add(m, T(g, g.cyl(r * 0.8, r * 0.8, 0.03, 16), 0, h - 0.03, 0));
    for (const y of [0.1, 0.3, 0.7, 0.9]) b.add('iron', T(g, g.torus(r * (y === 0.1 || y === 0.9 ? 0.86 : 0.985), 0.016, 5, 18), 0, h * y, 0, Math.PI / 2));
    b.col(-r * 0.9, 0, -r * 0.9, r * 0.9, h, r * 0.9);
    return b.done();
  },
  locker(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const w = o.w ?? 0.6;
    const h = o.h ?? 2;
    b.add('steel_dark', T(g, g.bevelBox(w, h, 0.5, 0.012), 0, h / 2, 0));
    b.add('iron', T(g, g.bevelBox(w - 0.08, h - 0.2, 0.02, 0.008), 0, h / 2, 0.255), T(g, g.box(0.04, 0.1, 0.03), w / 2 - 0.1, h / 2, 0.275));
    for (let i = 0; i < 5; i++) b.add('black', T(g, g.box(w * 0.5, 0.015, 0.01), 0, h - 0.25 - i * 0.04, 0.268));
    b.col(-w / 2, 0, -0.25, w / 2, h, 0.25, 'metal');
    return b.done();
  },
  rug(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const w = o.w ?? 3;
    const d = o.d ?? 2;
    const m = o.mat || 'carpet_red';
    b.add(m, T(g, g.box(w, 0.012, d), 0, 0.008, 0));
    b.add('gold', T(g, g.box(w - 0.2, 0.004, d - 0.2), 0, 0.016, 0), T(g, g.box(w - 0.3, 0.004, d - 0.3), 0, 0.018, 0));
    b.add(m, T(g, g.box(w - 0.36, 0.004, d - 0.36), 0, 0.02, 0));
    return b.done();
  },
  market_stall(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const w = o.w ?? 2.4;
    b.add('wood_planks', T(g, g.bevelBox(w, 0.08, 1.0, 0.012), 0, 0.9, 0), T(g, g.box(w, 0.8, 0.04), 0, 0.45, 0.45));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add('wood_dark', T(g, g.box(0.08, 2.4, 0.08), sx * (w / 2 - 0.05), 1.2, sz * 0.5));
    b.add(o.awning || 'fabric_red', T(g, g.box(w + 0.3, 0.04, 1.4), 0, 2.45, 0.1, 0.2));
    for (let i = 0; i < 5; i++) b.add('canvas', T(g, g.bevelBox(0.3, 0.2, 0.3, 0.03), -w / 2 + 0.35 + i * 0.42, 1.04, (i % 2) * 0.3 - 0.15));
    b.add('brass', T(g, g.cyl(0.09, 0.07, 0.22, 10), w / 2 - 0.3, 1.05, 0.2), T(g, g.cyl(0.07, 0.09, 0.18, 10), w / 2 - 0.55, 1.03, -0.1));
    b.col(-w / 2, 0, -0.5, w / 2, 0.95, 0.5);
    return b.done();
  },
  cart(P) {
    const b = builder(P);
    const g = b.g;
    b.add('wood_planks', T(g, g.box(1.2, 0.06, 2.0), 0, 0.7, 0), T(g, g.box(0.05, 0.4, 2.0), -0.6, 0.9, 0), T(g, g.box(0.05, 0.4, 2.0), 0.6, 0.9, 0), T(g, g.box(1.2, 0.4, 0.05), 0, 0.9, -1.0));
    for (const sx of [-1, 1]) {
      b.add('iron', T(g, g.torus(0.45, 0.04, 6, 20), sx * 0.72, 0.47, -0.2, 0, Math.PI / 2), T(g, g.cyl(0.06, 0.06, 0.16, 8), sx * 0.7, 0.47, -0.2, 0, 0, Math.PI / 2), T(g, g.box(0.06, 0.06, 1.3), sx * 0.5, 0.72, 1.55, -0.1));
      for (let i = 0; i < 6; i++) b.add('wood_dark', T(g, g.box(0.04, 0.86, 0.04), sx * 0.72, 0.47, -0.2, (i / 6) * Math.PI));
    }
    b.add('wood_dark', T(g, g.box(0.06, 0.06, 1.3), 0, 0.72, 1.55, -0.1));
    b.col(-0.75, 0, -1.0, 0.75, 1.1, 1.0);
    return b.done();
  },
};
