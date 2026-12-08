import * as THREE from 'three';
import { T, builder } from './props_arch.js';

function wheelGeo(g, r, t = 0.03, spokes = 5) {
  const parts = [g.torus(r, t, 6, 20), g.cyl(r * 0.2, r * 0.2, t * 2, 10)];
  for (let i = 0; i < spokes; i++) parts.push(T(g, g.box(r * 2, t, t * 0.8), 0, 0, 0, 0, 0, (i / spokes) * Math.PI));
  return g.merge(parts);
}

function collar(g, a, b, r) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = Math.hypot(d[0], d[1], d[2]) || 1;
  const t = (r * 0.6) / l;
  const p0 = [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t];
  const p1 = [b[0] - d[0] * t, b[1] - d[1] * t, b[2] - d[2] * t];
  return g.segTube(p0, p1, r, 12);
}

function pipeParts(g, pts, r, mat, flanges) {
  const out = [[mat, g.polyTube(pts, r, 10)]];
  if (flanges !== false) for (const p of pts) out.push(['brass_dark', T(g, g.sphere(r * 1.45, 10, 8), p[0], p[1], p[2])]);
  return out;
}

export const PROPS_TECH = {
  pipe_run(P, o = {}) {
    const b = builder(P);
    const pts = o.points || [[0, 0, 0], [4, 0, 0]];
    const r = o.r ?? 0.12;
    const mat = o.mat || 'copper';
    for (const [m, geo] of pipeParts(b.g, pts, r, mat, o.flanges)) b.add(m, geo);
    if (o.collide) {
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const c = pts[i + 1];
        b.col(Math.min(a[0], c[0]) - r, Math.min(a[1], c[1]) - r, Math.min(a[2], c[2]) - r, Math.max(a[0], c[0]) + r, Math.max(a[1], c[1]) + r, Math.max(a[2], c[2]) + r, 'metal');
      }
    }
    return b.done();
  },
  pipe_straight(P, o = {}) {
    const len = o.len ?? 4;
    const ax = o.axis === 'y' ? [0, 1, 0] : o.axis === 'z' ? [0, 0, 1] : [1, 0, 0];
    const h = len / 2;
    return PROPS_TECH.pipe_run(P, { ...o, points: [[-ax[0] * h, -ax[1] * h, -ax[2] * h], [ax[0] * h, ax[1] * h, ax[2] * h]] });
  },
  pipe_vertical(P, o = {}) {
    return PROPS_TECH.pipe_run(P, { ...o, points: [[0, 0, 0], [0, o.h ?? 4, 0]] });
  },
  pipe_valve(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const r = o.r ?? 0.2;
    if (o.wall) b.add('copper', g.segTube([0, 0, 0], [0, 0, 0.25], r * 0.6, 10), T(g, g.cyl(r * 0.9, r * 0.9, 0.06, 12), 0, 0, 0.22, Math.PI / 2));
    else b.add('copper', g.segTube([0, 0, 0], [0, 0.5, 0], r * 0.6, 10), T(g, g.cyl(r * 0.9, r * 0.9, 0.06, 12), 0, 0.48, 0));
    const w = b.mesh('brass', wheelGeo(g, r));
    w.position.set(0, o.wall ? 0 : 0.56, o.wall ? 0.28 : 0);
    if (!o.wall) w.rotation.x = Math.PI / 2;
    b.dyn(() => (b.ud._w = w));
    b.anim((t) => {
      if (b.ud._w && o.spin) b.ud._w.rotation.z = t * o.spin;
    });
    const grp = b.done();
    grp.add(w);
    grp.userData.setState = (n, v) => {
      if (n === 'turn' && grp.userData._w) grp.userData._w.rotation.z = v * 4;
    };
    return grp;
  },
  pipe_bundle(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const len = o.len ?? 6;
    const n = o.n ?? 3;
    const mats = ['copper', 'brass_dark', 'iron_rusty', 'copper_oxidized'];
    for (let i = 0; i < n; i++) {
      const z = (i - (n - 1) / 2) * 0.32;
      b.add(mats[i % mats.length], g.segTube([-len / 2, 0, z], [len / 2, 0, z], 0.11, 10), T(g, g.sphere(0.16, 10, 8), -len / 2, 0, z), T(g, g.sphere(0.16, 10, 8), len / 2, 0, z));
    }
    for (let x = -len / 2 + 0.6; x < len / 2; x += 1.6) b.add('iron', T(g, g.box(0.08, 0.36, n * 0.32 + 0.2), x, 0, 0), T(g, g.box(0.06, 0.5, 0.06), x, -0.25, 0));
    return b.done();
  },
  steam_vent(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    b.add('iron', T(g, g.cyl(0.22, 0.26, 0.1, 14), 0, 0.05, 0), T(g, g.ringGeo(0.3, 0.22, 0.03, 16), 0, 0.03, 0, Math.PI / 2));
    b.add('black', T(g, g.cyl(0.2, 0.2, 0.02, 14), 0, 0.095, 0));
    b.emit('steam', [0, 0.12, 0], o.dir || [0, 1, 0], o.rate ?? 1, 0.3);
    return b.done();
  },
  boiler(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const h = o.h ?? 2.6;
    const r = o.r ?? 0.9;
    b.add('copper', T(g, g.lathe([[r * 0.7, 0], [r, h * 0.12], [r, h * 0.72], [r * 0.75, h * 0.9], [r * 0.3, h], [0.01, h]], 22), 0, 0, 0));
    for (const y of [0.16, 0.4, 0.68]) b.add('brass_dark', T(g, g.torus(r * 1.01, 0.03, 6, 26), 0, h * y, 0, Math.PI / 2));
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      b.add('brass', T(g, g.sphere(0.03, 6, 5), Math.cos(a) * r * 1.02, h * 0.54, Math.sin(a) * r * 1.02));
    }
    b.add('iron', T(g, g.bevelBox(r * 0.9, 0.6, 0.3, 0.03), 0, 0.35, r * 0.9), T(g, g.cyl(0.14, 0.16, h * 0.5, 12), 0, h * 1.2, 0));
    b.add('glow_ember', T(g, g.box(r * 0.5, 0.22, 0.02), 0, 0.3, r * 0.9 + 0.16));
    b.add('brass', T(g, g.ringGeo(0.16, 0.12, 0.05, 16), 0, h * 0.62, r + 0.02), T(g, g.cyl(0.12, 0.12, 0.02, 16), 0, h * 0.62, r, Math.PI / 2));
    b.add('copper', g.polyTube([[r * 0.9, h * 0.3, 0], [r * 1.5, h * 0.3, 0], [r * 1.5, 0, 0]], 0.07, 8));
    b.light(0, 0.4, r * 0.9 + 0.8, 0xff6a1a, 22, 7, 0.3);
    b.emit('steam', [0, h * 1.45, 0], [0, 1, 0], 0.6, 0.3);
    b.sound('loop_steam', [0, h * 0.5, 0], 0.35);
    b.col(-r, 0, -r, r, h, r, 'metal');
    return b.done();
  },
  tank(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const h = o.h ?? 3;
    const r = o.r ?? 1;
    const m = o.mat || 'iron_rusty';
    b.add(m, T(g, g.lathe([[r, 0], [r, h * 0.85], [r * 0.8, h * 0.96], [0.01, h]], 24), 0, 0, 0));
    for (const y of [0.08, 0.3, 0.55, 0.8]) b.add('iron', T(g, g.torus(r * 1.005, 0.035, 6, 28), 0, h * y, 0, Math.PI / 2));
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      b.add('iron', T(g, g.sphere(0.035, 6, 5), Math.cos(a) * r * 1.02, h * 0.42, Math.sin(a) * r * 1.02), T(g, g.sphere(0.035, 6, 5), Math.cos(a) * r * 1.02, h * 0.68, Math.sin(a) * r * 1.02));
    }
    for (const sx of [-1, 1]) b.add('iron', T(g, g.box(0.04, h * 0.85, 0.04), sx * 0.2, h * 0.43, r + 0.08));
    for (let y = 0.3; y < h * 0.85; y += 0.3) b.add('iron', T(g, g.box(0.4, 0.03, 0.03), 0, y, r + 0.08));
    b.add('brass', T(g, g.cyl(0.12, 0.12, 0.1, 12), 0, h + 0.05, 0));
    b.col(-r, 0, -r, r, h, r, 'metal');
    return b.done();
  },
  tank_h(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const len = o.len ?? 4;
    const r = o.r ?? 1;
    const m = o.mat || 'iron_rusty';
    b.add(m, T(g, g.cyl(r, r, len, 22), 0, r + 0.3, 0, 0, 0, Math.PI / 2), T(g, g.sphere(r, 18, 12), -len / 2, r + 0.3, 0, 0, 0, 0, [0.4, 1, 1]), T(g, g.sphere(r, 18, 12), len / 2, r + 0.3, 0, 0, 0, 0, [0.4, 1, 1]));
    for (const x of [-len * 0.3, 0, len * 0.3]) b.add('iron', T(g, g.torus(r * 1.01, 0.035, 6, 24), x, r + 0.3, 0, 0, Math.PI / 2));
    for (const x of [-len * 0.3, len * 0.3]) b.add('stone_smooth', T(g, g.bevelBox(0.5, 0.5, r * 1.7, 0.03), x, 0.25, 0));
    b.add('brass', T(g, g.cyl(0.12, 0.12, 0.14, 12), 0, r * 2 + 0.35, 0));
    b.col(-len / 2 - r * 0.4, 0, -r, len / 2 + r * 0.4, r * 2 + 0.3, r, 'metal');
    return b.done();
  },
  furnace(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const w = o.w ?? 2;
    const h = o.h ?? 2.4;
    const d = o.d ?? 1.6;
    b.add('brick_dark', T(g, g.bevelBox(w, h, d, 0.03), 0, h / 2, 0), T(g, g.bevelBox(w * 0.5, h * 0.8, d * 0.5, 0.03), 0, h + h * 0.4, -d * 0.15));
    b.add('iron', T(g, g.arch({ w: w * 0.5, h: h * 0.45, depth: 0.12, frame: 0.12, round: true }), 0, 0.1, d / 2 + 0.03), T(g, g.cyl(0.2, 0.24, h * 0.9, 12), 0, h * 2.2, -d * 0.15));
    b.add('glow_ember', T(g, g.box(w * 0.48, h * 0.38, 0.02), 0, 0.1 + h * 0.19, d / 2 + 0.01));
    for (let i = 0; i < 6; i++) b.add('iron', T(g, g.box(0.04, h * 0.4, 0.04), -w * 0.2 + (i * w * 0.4) / 5, 0.1 + h * 0.19, d / 2 + 0.05));
    b.light(0, 0.8, d / 2 + 0.9, 0xff6a1a, 45, 10, 0.35);
    b.emit('smoke', [0, h * 2.7, -d * 0.15], [0, 1, 0], 0.8, 0.4);
    b.sound('loop_steam', [0, 0.5, d / 2], 0.3);
    b.col(-w / 2, 0, -d / 2, w / 2, h, d / 2, 'stone');
    return b.done();
  },
  pump(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const w = o.w ?? 1.2;
    b.add('iron', T(g, g.bevelBox(w, 0.25, 0.7, 0.02), 0, 0.125, 0), T(g, g.cyl(0.16, 0.18, 0.9, 12), -w * 0.2, 0.7, 0), T(g, g.bevelBox(0.12, 0.8, 0.12, 0.01), w * 0.25, 0.65, 0));
    b.add('copper', g.polyTube([[-w * 0.2, 1.15, 0], [-w * 0.2, 1.4, 0], [w * 0.4, 1.4, 0], [w * 0.4, 0.3, 0]], 0.06, 8));
    const arm = new THREE.Group();
    arm.position.set(w * 0.25, 1.05, 0);
    arm.userData.dynamic = true;
    arm.add(b.mesh('steel_dark', g.merge([T(g, g.box(w * 0.9, 0.07, 0.07), -w * 0.2, 0, 0), T(g, g.cyl(0.06, 0.06, 0.12, 8), 0, 0, 0, Math.PI / 2)])));
    b.dyn(() => (b.ud._arm = arm));
    b.anim((t) => {
      if (b.ud._arm) b.ud._arm.rotation.z = Math.sin(t * 3) * 0.22;
    });
    b.sound('loop_engine', [0, 0.5, 0], 0.25);
    b.col(-w / 2, 0, -0.35, w / 2, 1.3, 0.35, 'metal');
    const grp = b.done();
    grp.add(arm);
    return grp;
  },
  pressure_gauge(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const r = o.r ?? 0.18;
    b.add('brass', T(g, g.ringGeo(r, r * 0.82, 0.06, 20), 0, 0, 0.03), T(g, g.cyl(0.03, 0.03, 0.1, 8), 0, -r - 0.04, 0.02));
    b.add('parchment', T(g, g.cyl(r * 0.84, r * 0.84, 0.01, 20), 0, 0, 0.02, Math.PI / 2));
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI * 1.2 - (i / 8) * Math.PI * 1.4;
      b.add('black', T(g, g.box(0.008, r * 0.16, 0.004), Math.cos(a) * r * 0.68, Math.sin(a) * r * 0.68, 0.03, 0, 0, a - Math.PI / 2));
    }
    const nd = b.mesh('black', T(g, g.box(0.012, r * 0.7, 0.004), 0, r * 0.3, 0));
    nd.position.z = 0.035;
    b.dyn(() => (b.ud._n = nd));
    b.anim((t) => {
      if (b.ud._n) b.ud._n.rotation.z = -0.9 + Math.sin(t * 0.7) * 0.35 + Math.sin(t * 5.3) * 0.03;
    });
    const grp = b.done();
    grp.add(nd);
    return grp;
  },
  gear(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const r = o.r ?? 0.6;
    const ax = o.axis || 'z';
    const geo = g.gear({ r, teeth: o.teeth ?? Math.max(8, Math.round(r * 20)), tooth: Math.min(0.12, r * 0.14), thick: o.thick ?? 0.12, hole: o.hole ?? r * 0.12, spokes: o.spokes ?? (r > 0.4 ? 5 : 0) });
    if (ax === 'y') g.xf(geo, { r: [Math.PI / 2, 0, 0] });
    else if (ax === 'x') g.xf(geo, { r: [0, Math.PI / 2, 0] });
    const m = b.mesh(o.mat || 'brass', geo);
    b.dyn(() => (b.ud._m = m));
    const sp = o.speed ?? 0.6;
    b.anim((t) => {
      const mm = b.ud._m;
      if (!mm) return;
      if (ax === 'y') mm.rotation.y = t * sp;
      else if (ax === 'x') mm.rotation.x = t * sp;
      else mm.rotation.z = t * sp;
    });
    if (o.collide) {
      const t = (o.thick ?? 0.12) / 2;
      if (ax === 'y') b.col(-r, -t, -r, r, t, r, 'metal');
      else if (ax === 'x') b.col(-t, -r, -r, t, r, r, 'metal');
      else b.col(-r, -r, -t, r, r, t, 'metal');
    }
    const grp = b.done();
    grp.add(m);
    return grp;
  },
  gear_wall(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const r = o.r ?? 1.2;
    const rng = P.rng;
    b.add('iron', T(g, g.bevelBox(r * 2.6, r * 2.2, 0.08, 0.02), 0, 0, 0.04));
    for (const [x, y] of [[-1.2, 1], [1.2, 1], [-1.2, -1], [1.2, -1]]) b.add('brass_dark', T(g, g.sphere(0.06, 8, 6), x * r, y * r, 0.09));
    const specs = [];
    let x = -r * 0.95;
    let y = r * 0.5;
    const mats = ['brass', 'copper', 'brass_dark', 'bronze', 'brass_polished'];
    for (let i = 0; i < 5; i++) {
      const rr = r * rng.range(0.22, 0.42);
      const teeth = Math.max(8, Math.round(rr * 26));
      specs.push({ x, y, rr, teeth, dir: i % 2 ? -1 : 1, mat: mats[i % mats.length], ph: rng.range(0, 6) });
      x += rr * 1.55;
      y += (i % 2 ? -1 : 1) * rr * 0.9;
      if (x > r * 0.9) {
        x = -r * 0.6;
        y -= r * 0.6;
      }
    }
    const grp = b.done();
    const ms = [];
    for (const s of specs) {
      const m = b.mesh(s.mat, g.gear({ r: s.rr, teeth: s.teeth, tooth: s.rr * 0.14, thick: 0.07, hole: s.rr * 0.14, spokes: 4 }));
      m.position.set(s.x, s.y, 0.12 + (ms.length % 2) * 0.05);
      m.rotation.z = s.ph;
      grp.add(m);
      ms.push([m, s]);
    }
    grp.userData.animate = (t) => {
      for (const [m, s] of ms) m.rotation.z = s.ph + s.dir * t * (6 / s.teeth);
    };
    return grp;
  },
  gear_big(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const r = o.r ?? 3;
    const th = o.thick ?? 0.4;
    b.add('iron', T(g, g.cyl(r * 0.1, r * 0.1, th * 3, 14), 0, 0, -th * 0.6, Math.PI / 2), T(g, g.bevelBox(r * 0.5, r * 2.3, th * 1.2, 0.03), 0, -r * 0.2, -th * 1.6), T(g, g.bevelBox(r * 1.2, r * 0.4, th * 2, 0.03), 0, -r * 1.1, -th * 1.2));
    const m = b.mesh(o.mat || 'brass', g.gear({ r, teeth: Math.round(r * 9), tooth: r * 0.06, thick: th, hole: r * 0.1, spokes: 6 }));
    b.dyn(() => (b.ud._m = m));
    const sp = o.speed ?? 0.15;
    b.anim((t) => {
      if (b.ud._m) b.ud._m.rotation.z = t * sp;
    });
    if (o.collide !== false) b.col(-r * 0.8, -r * 0.8, -th, r * 0.8, r * 0.8, th, 'metal');
    b.sound('loop_clock_tick', [0, 0, 0], 0.3);
    const grp = b.done();
    grp.add(m);
    return grp;
  },
  pendulum(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const len = o.len ?? 4;
    const r = o.r ?? 0.5;
    b.add('brass', T(g, g.cyl(0.08, 0.08, 0.3, 10), 0, 0, 0, Math.PI / 2), T(g, g.box(0.3, 0.16, 0.4), 0, 0.08, 0));
    const arm = new THREE.Group();
    arm.userData.dynamic = true;
    arm.add(b.mesh('steel_dark', T(g, g.box(0.05, len, 0.05), 0, -len / 2, 0)));
    arm.add(b.mesh('brass_polished', g.merge([T(g, g.cyl(r, r, 0.1, 24), 0, -len - r * 0.6, 0, Math.PI / 2), T(g, g.cone(r * 0.5, r * 0.6, 12), 0, -len - r * 1.35, 0, Math.PI)])));
    b.dyn(() => (b.ud._a = arm));
    const sp = o.speed ?? 0.8;
    b.anim((t) => {
      if (b.ud._a) b.ud._a.rotation.z = Math.sin(t * sp) * 0.45;
    });
    b.sound('loop_clock_tick', [0, -len, 0], 0.35);
    const grp = b.done();
    grp.add(arm);
    return grp;
  },
  clock_wall(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const r = o.r ?? 0.6;
    b.add('brass', T(g, g.ringGeo(r, r * 0.88, 0.08, 28), 0, 0, 0.04), T(g, g.cyl(r * 0.9, r * 0.9, 0.03, 28), 0, 0, 0.02, Math.PI / 2));
    b.add('parchment', T(g, g.cyl(r * 0.88, r * 0.88, 0.012, 28), 0, 0, 0.05, Math.PI / 2));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      b.add('black', T(g, g.box(r * 0.035, r * (i % 3 ? 0.1 : 0.18), 0.008), Math.sin(a) * r * 0.72, Math.cos(a) * r * 0.72, 0.06, 0, 0, -a));
    }
    const hh = b.mesh('black', T(g, g.box(r * 0.06, r * 0.45, 0.01), 0, r * 0.22, 0));
    const mh = b.mesh('black', T(g, g.box(r * 0.04, r * 0.7, 0.01), 0, r * 0.35, 0.012));
    hh.position.z = 0.07;
    mh.position.z = 0.075;
    const grp = b.done();
    grp.add(hh, mh);
    grp.userData.animate = (t) => {
      mh.rotation.z = -t * 0.05;
      hh.rotation.z = -t * 0.05 / 12;
    };
    return grp;
  },
  clock_face(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const r = o.r ?? 4;
    b.add('brass_dark', T(g, g.ringGeo(r, r * 0.86, 0.4, 48), 0, 0, 0.2), T(g, g.cyl(r * 0.88, r * 0.88, 0.1, 48), 0, 0, 0.05, Math.PI / 2));
    b.add('parchment', T(g, g.cyl(r * 0.86, r * 0.86, 0.02, 48), 0, 0, 0.12, Math.PI / 2));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      b.add('black', T(g, g.box(r * 0.05, r * (i % 3 ? 0.1 : 0.18), 0.03), Math.sin(a) * r * 0.72, Math.cos(a) * r * 0.72, 0.15, 0, 0, -a));
    }
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      b.add('gold', T(g, g.sphere(r * 0.02, 6, 5), Math.sin(a) * r * 0.93, Math.cos(a) * r * 0.93, 0.42));
    }
    const hh = b.mesh('black', T(g, g.box(r * 0.06, r * 0.45, 0.04), 0, r * 0.2, 0));
    const mh = b.mesh('black', T(g, g.box(r * 0.035, r * 0.72, 0.04), 0, r * 0.33, 0.05));
    hh.position.z = 0.2;
    mh.position.z = 0.24;
    b.light(0, 0, 1.5, 0xffd9a0, 40, 14, 0.02);
    b.sound('loop_clock_tick', [0, 0, 0.5], 0.5);
    const grp = b.done();
    grp.add(hh, mh);
    grp.userData.animate = (t) => {
      mh.rotation.z = -t * 0.02;
      hh.rotation.z = -t * 0.02 / 12;
    };
    return grp;
  },
  engine(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const w = o.w ?? 3;
    const h = o.h ?? 2.4;
    const d = o.d ?? 1.6;
    b.add('iron', T(g, g.bevelBox(w, 0.3, d, 0.03), 0, 0.15, 0), T(g, g.bevelBox(w * 0.45, h * 0.55, d * 0.8, 0.04), -w * 0.2, 0.3 + h * 0.275, 0));
    b.add('copper', T(g, g.cyl(d * 0.32, d * 0.32, w * 0.4, 18), -w * 0.2, 0.3 + h * 0.62, 0, 0, 0, Math.PI / 2));
    for (let i = 0; i < 5; i++) b.add('brass_dark', T(g, g.torus(d * 0.325, 0.025, 6, 22), -w * 0.36 + i * w * 0.08, 0.3 + h * 0.62, 0, 0, Math.PI / 2));
    b.add('iron', T(g, g.cyl(0.14, 0.17, h * 0.6, 12), -w * 0.3, 0.3 + h * 1.1, 0));
    for (const sz of [-1, 1]) b.add('steel_dark', T(g, g.cyl(0.2, 0.2, h * 0.5, 14), w * 0.28, 0.3 + h * 0.25, sz * d * 0.25));
    b.add('copper', g.polyTube([[-w * 0.2, 0.3 + h * 0.62, d * 0.3], [-w * 0.2, 0.3 + h * 0.9, d * 0.3], [w * 0.28, 0.3 + h * 0.9, d * 0.25], [w * 0.28, 0.3 + h * 0.5, d * 0.25]], 0.07, 8));
    const fw = b.mesh('iron', g.merge([g.torus(0.55, 0.07, 8, 26), T(g, g.box(1.05, 0.07, 0.05), 0, 0, 0), T(g, g.box(0.07, 1.05, 0.05), 0, 0, 0), T(g, g.cyl(0.09, 0.09, 0.16, 10), 0, 0, 0, Math.PI / 2)]));
    fw.position.set(w * 0.28, 0.3 + h * 0.45, d * 0.5 + 0.1);
    const rods = [];
    for (const sz of [-1, 1]) {
      const rod = b.mesh('brass_polished', T(g, g.cyl(0.05, 0.05, 0.5, 8), 0, 0.25, 0));
      rod.position.set(w * 0.28, 0.3 + h * 0.5, sz * d * 0.25);
      rods.push(rod);
    }
    b.anim((t) => {
      fw.rotation.z = t * 2.4;
      for (let i = 0; i < rods.length; i++) rods[i].position.y = 0.3 + h * 0.5 + Math.sin(t * 2.4 + i * Math.PI) * 0.2;
    });
    b.emit('steam', [-w * 0.3, 0.3 + h * 1.4, 0], [0, 1, 0], 0.8, 0.35);
    b.sound('loop_engine', [0, 1, 0], 0.5);
    b.light(-w * 0.2, 0.9, d * 0.5, 0xff8a3a, 14, 6, 0.3);
    b.col(-w / 2, 0, -d / 2, w / 2, h, d / 2, 'metal');
    const grp = b.done();
    grp.add(fw, ...rods);
    return grp;
  },
  piston_press(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const h = o.h ?? 3;
    b.add('iron', T(g, g.bevelBox(1.4, 0.4, 1.2, 0.03), 0, 0.2, 0), T(g, g.bevelBox(1.0, 0.5, 0.9, 0.03), 0, 0.65, 0));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add('iron', T(g, g.box(0.12, h, 0.12), sx * 0.6, h / 2, sz * 0.5));
    b.add('iron', T(g, g.bevelBox(1.5, 0.5, 1.3, 0.03), 0, h, 0), T(g, g.cyl(0.28, 0.3, 0.8, 14), 0, h + 0.6, 0));
    const ram = b.mesh('steel_dark', g.merge([T(g, g.cyl(0.12, 0.12, 1.3, 12), 0, 0.65, 0), T(g, g.bevelBox(0.8, 0.3, 0.7, 0.03), 0, 0.1, 0)]));
    ram.position.y = 1.9;
    const sp = o.speed ?? 1;
    b.anim((t) => {
      const k = (Math.sin(t * sp * 2) + 1) / 2;
      ram.position.y = 1.9 - Math.pow(k, 4) * 0.85;
    });
    b.col(-0.7, 0, -0.6, 0.7, h + 0.5, 0.6, 'metal');
    const grp = b.done();
    grp.add(ram);
    return grp;
  },
  generator(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const h = o.h ?? 2.2;
    b.add('iron', T(g, g.cyl(0.7, 0.8, 0.4, 18), 0, 0.2, 0), T(g, g.cyl(0.5, 0.6, 0.25, 18), 0, h - 0.1, 0), T(g, g.sphere(0.3, 12, 8), 0, h + 0.1, 0));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      b.add('brass', T(g, g.cyl(0.03, 0.03, h - 0.6, 6), Math.cos(a) * 0.52, h / 2 + 0.05, Math.sin(a) * 0.52));
    }
    for (const y of [0.6, 0.95, 1.3, 1.65]) b.add('copper', T(g, g.torus(0.36, 0.05, 8, 22), 0, y, 0, Math.PI / 2));
    b.add('glass', T(g, g.cyl(0.46, 0.46, h - 0.7, 20, 1, true), 0, h / 2 + 0.05, 0));
    const core = b.mesh('glow_aether', g.merge([T(g, g.cyl(0.1, 0.1, h - 0.9, 10), 0, 0, 0), T(g, g.sphere(0.18, 12, 10), 0, 0.2, 0)]));
    core.position.y = h / 2 + 0.05;
    b.anim((t) => {
      core.rotation.y = t * 1.5;
      core.scale.setScalar(1 + Math.sin(t * 4) * 0.06);
    });
    b.light(0, h / 2, 0.9, 0x5fe8ff, 40, 12, 0.15);
    b.emit('sparks', [0, h + 0.3, 0], [0, 1, 0], 0.25, 0.6);
    b.sound('loop_generator', [0, 1, 0], 0.45);
    b.col(-0.75, 0, -0.75, 0.75, h + 0.3, 0.75, 'metal');
    const grp = b.done();
    grp.add(core);
    return grp;
  },
  aether_tank(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const h = o.h ?? 1.8;
    b.add('brass_dark', T(g, g.cyl(0.5, 0.56, 0.3, 16), 0, 0.15, 0), T(g, g.cyl(0.46, 0.5, 0.25, 16), 0, h - 0.1, 0), T(g, g.sphere(0.2, 10, 8), 0, h + 0.08, 0));
    b.add('glass', T(g, g.cyl(0.44, 0.44, h - 0.55, 18, 1, true), 0, h / 2 + 0.05, 0));
    b.add('glow_aether', T(g, g.cyl(0.38, 0.38, h - 0.7, 16), 0, h / 2, 0));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      b.add('brass', T(g, g.cyl(0.025, 0.025, h - 0.5, 6), Math.cos(a) * 0.47, h / 2, Math.sin(a) * 0.47));
    }
    b.light(0, h / 2, 0.7, 0x5fe8ff, 26, 9, 0.1);
    b.col(-0.55, 0, -0.55, 0.55, h + 0.2, 0.55, 'glass');
    return b.done();
  },
  control_panel(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const w = o.w ?? 1.6;
    b.add('iron', T(g, g.bevelBox(w, 0.85, 0.6, 0.02), 0, 0.425, 0), T(g, g.bevelBox(w, 0.5, 0.12, 0.02), 0, 1.1, -0.16, -0.45));
    for (let i = 0; i < 4; i++) {
      const x = -w / 2 + (w * (i + 0.5)) / 4;
      b.add('brass', T(g, g.ringGeo(0.11, 0.085, 0.03, 16), x, 1.12, -0.1, -0.45), T(g, g.cyl(0.02, 0.02, 0.16, 6), x, 0.98, 0.05, 0.5));
      b.add('parchment', T(g, g.cyl(0.09, 0.09, 0.01, 16), x, 1.115, -0.105, Math.PI / 2 - 0.45));
      b.add('fabric_red', T(g, g.sphere(0.035, 8, 6), x, 1.07, 0.13));
    }
    const lamps = [];
    for (let i = 0; i < 6; i++) {
      const m = b.mesh(i % 2 ? 'glow_amber' : 'glow_green', T(g, g.sphere(0.03, 8, 6), 0, 0, 0));
      m.position.set(-w / 2 + 0.2 + i * ((w - 0.4) / 5), 0.78, 0.31);
      lamps.push(m);
    }
    b.anim((t) => {
      for (let i = 0; i < lamps.length; i++) lamps[i].visible = Math.sin(t * (2 + i * 0.7) + i * 1.9) > -0.3;
    });
    b.col(-w / 2, 0, -0.3, w / 2, 1.25, 0.3, 'metal');
    const grp = b.done();
    grp.add(...lamps);
    return grp;
  },
  conveyor(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const len = o.len ?? 6;
    const w = o.w ?? 1.2;
    b.add('iron', T(g, g.box(len, 0.12, 0.08), 0, 0.72, w / 2), T(g, g.box(len, 0.12, 0.08), 0, 0.72, -w / 2));
    for (let x = -len / 2 + 0.3; x < len / 2; x += 1.4) for (const sz of [-1, 1]) b.add('iron', T(g, g.box(0.08, 0.66, 0.08), x, 0.33, sz * (w / 2)));
    for (const sx of [-1, 1]) b.add('steel_dark', T(g, g.cyl(0.09, 0.09, w, 12), sx * (len / 2 - 0.09), 0.72, 0, Math.PI / 2));
    b.add('black', T(g, g.box(len - 0.2, 0.02, w - 0.14), 0, 0.78, 0));
    const n = Math.round(len / 0.3);
    const sp = o.speed ?? 0.6;
    const slats = [];
    for (let i = 0; i < n; i++) {
      const m = b.mesh('steel_dark', T(g, g.box(0.04, 0.015, w - 0.18), 0, 0, 0));
      slats.push([m, i / n]);
      m.position.y = 0.795;
    }
    b.anim((t) => {
      for (const [m, ph] of slats) m.position.x = -len / 2 + 0.1 + (((ph + (t * sp) / len) % 1) * (len - 0.2));
    });
    b.sound('loop_conveyor', [0, 0.7, 0], 0.3);
    b.col(-len / 2, 0, -w / 2, len / 2, 0.8, w / 2, 'metal');
    const grp = b.done();
    grp.add(...slats.map((s) => s[0]));
    return grp;
  },
  crane(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const h = o.h ?? 5;
    const arm = o.arm ?? 4;
    b.add('iron', T(g, g.bevelBox(1.0, 0.3, 1.0, 0.03), 0, 0.15, 0), T(g, g.cyl(0.14, 0.18, h, 12), 0, h / 2, 0), T(g, g.box(arm, 0.18, 0.18), arm / 2 - 0.6, h, 0), T(g, g.box(0.08, 0.08, Math.hypot(arm, h * 0.4)), arm * 0.2, h + h * 0.2, 0, 0, 0, -Math.atan2(arm, h * 0.4) + Math.PI / 2));
    b.add('iron', T(g, g.bevelBox(0.7, 0.5, 0.5, 0.03), -1.0, h - 0.1, 0), T(g, g.cyl(0.015, 0.015, h * 0.6, 5), arm - 0.8, h - h * 0.3, 0), T(g, g.torus(0.1, 0.025, 6, 12), arm - 0.8, h - h * 0.6 - 0.1, 0));
    b.col(-0.5, 0, -0.5, 0.5, h, 0.5, 'metal');
    return b.done();
  },
  lift_platform(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const w = o.w ?? 2;
    const d = o.d ?? 2;
    b.add('iron', T(g, g.bevelBox(w, 0.12, d, 0.02), 0, -0.06, 0), T(g, g.bevelBox(w - 0.3, 0.02, d - 0.3, 0.005), 0, 0.005, 0));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      b.add('brass_dark', T(g, g.box(0.1, 2.6, 0.1), sx * (w / 2 - 0.05), 1.3, sz * (d / 2 - 0.05)), T(g, g.gear({ r: 0.16, teeth: 10, thick: 0.05, hole: 0.03 }), sx * (w / 2 - 0.05), 2.6, sz * (d / 2 - 0.05), 0, sz * Math.PI / 2));
    }
    b.add('brass_dark', T(g, g.box(w, 0.1, 0.1), 0, 2.6, d / 2 - 0.05), T(g, g.box(w, 0.1, 0.1), 0, 2.6, -d / 2 + 0.05), T(g, g.box(0.1, 0.1, d), w / 2 - 0.05, 2.6, 0), T(g, g.box(0.1, 0.1, d), -w / 2 + 0.05, 2.6, 0));
    b.add('glow_aether', T(g, g.sphere(0.09, 10, 8), 0, 2.55, 0));
    b.light(0, 2.3, 0, 0x5fe8ff, 16, 7, 0.05);
    return b.done();
  },
  cage(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const w = o.w ?? 2;
    const h = o.h ?? 2.4;
    const d = o.d ?? 2;
    b.add('iron', T(g, g.box(w, 0.06, d), 0, 0.03, 0), T(g, g.box(w, 0.06, d), 0, h, 0));
    const bar = (x, z) => b.add('iron', T(g, g.cyl(0.02, 0.02, h, 6), x, h / 2, z));
    for (let x = -w / 2; x <= w / 2 + 0.01; x += w / 8) {
      bar(x, -d / 2);
      if (Math.abs(x) > w / 4) bar(x, d / 2);
    }
    for (let z = -d / 2; z <= d / 2 + 0.01; z += d / 8) {
      bar(-w / 2, z);
      bar(w / 2, z);
    }
    const door = new THREE.Group();
    door.position.set(-w / 4, 0, d / 2);
    door.userData.dynamic = true;
    const dg = [T(g, g.box(w / 2, 0.05, 0.04), w / 4, h - 0.1, 0), T(g, g.box(w / 2, 0.05, 0.04), w / 4, 0.1, 0), T(g, g.box(0.05, h, 0.04), 0, h / 2, 0), T(g, g.box(0.05, h, 0.04), w / 2, h / 2, 0)];
    for (let i = 1; i < 4; i++) dg.push(T(g, g.cyl(0.02, 0.02, h - 0.2, 6), (w / 2) * (i / 4), h / 2, 0));
    door.add(b.mesh('iron', g.merge(dg)));
    b.col(-w / 2, 0, -d / 2, w / 2, h, -d / 2 + 0.06, 'metal');
    b.col(-w / 2, 0, -d / 2, -w / 2 + 0.06, h, d / 2, 'metal');
    b.col(w / 2 - 0.06, 0, -d / 2, w / 2, h, d / 2, 'metal');
    const grp = b.done();
    grp.add(door);
    grp.userData.setState = (n, v) => {
      if (n === 'open') door.rotation.y = -v * 1.7;
    };
    return grp;
  },
  airship(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const len = o.len ?? 18;
    const r = o.r ?? 3.2;
    b.add('canvas', T(g, g.sphere(r, 24, 16), 0, 0, 0, 0, 0, 0, [1, 1, len / 2 / r]));
    for (const z of [-len * 0.3, -len * 0.1, len * 0.1, len * 0.3]) b.add('brass_dark', T(g, g.torus(r * Math.sqrt(1 - ((z / (len / 2)) ** 2)) + 0.02, 0.05, 6, 28), 0, 0, z));
    b.add('fabric_red', T(g, g.box(0.08, r * 0.9, r * 1.1), 0, r * 0.5, -len / 2 + r * 0.5), T(g, g.box(r * 1.6, 0.08, r * 1.0), 0, 0, -len / 2 + r * 0.5));
    b.add('wood_dark', T(g, g.bevelBox(r * 0.9, r * 0.45, len * 0.36, 0.1), 0, -r - r * 0.35, 0));
    b.add('glass', T(g, g.box(r * 0.92, r * 0.14, len * 0.3), 0, -r - r * 0.27, 0));
    for (const sx of [-1, 1]) for (const z of [-len * 0.14, len * 0.14]) b.add('iron', T(g, g.cyl(0.02, 0.02, r * 0.6, 5), sx * r * 0.4, -r - r * 0.05, z));
    for (const sx of [-1, 1]) {
      b.add('brass', T(g, g.cyl(0.16, 0.2, 0.8, 10), sx * (r * 0.55 + 0.4), -r - r * 0.3, len * 0.12, Math.PI / 2));
    }
    const props = [];
    for (const sx of [-1, 1]) {
      const pr = b.mesh('wood_dark', g.merge([T(g, g.box(1.6, 0.14, 0.03), 0, 0, 0), T(g, g.box(0.14, 1.6, 0.03), 0, 0, 0)]));
      pr.position.set(sx * (r * 0.55 + 0.4), -r - r * 0.3, len * 0.12 + 0.5);
      props.push(pr);
    }
    b.light(0, -r - r * 0.6, len * 0.18, 0xffc878, 30, 12, 0.05);
    b.anim((t) => {
      for (const p of props) p.rotation.z = t * 9;
    });
    const grp = b.done();
    grp.add(...props);
    return grp;
  },
  tram(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const len = o.len ?? 6;
    const w = o.w ?? 2.4;
    b.add('wood_panel', T(g, g.bevelBox(w, 1.1, len, 0.05), 0, 1.15, 0), T(g, g.bevelBox(w - 0.2, 1.0, len - 0.4, 0.05), 0, 2.2, 0), T(g, g.bevelBox(w + 0.2, 0.14, len + 0.3, 0.04), 0, 2.78, 0));
    b.add('iron', T(g, g.bevelBox(w + 0.1, 0.3, len + 0.1, 0.03), 0, 0.5, 0));
    for (let i = 0; i < 5; i++) {
      const z = -len / 2 + (len * (i + 0.5)) / 5;
      for (const sx of [-1, 1]) b.add('glass', T(g, g.box(0.02, 0.7, len / 5 - 0.25), sx * (w / 2 - 0.09), 2.2, z));
    }
    for (const sx of [-1, 1]) for (const z of [-len * 0.3, len * 0.3]) b.add('steel_dark', T(g, g.cyl(0.34, 0.34, 0.12, 16), sx * (w / 2 - 0.1), 0.34, z, 0, 0, Math.PI / 2));
    b.add('brass', T(g, g.cyl(0.16, 0.2, 0.5, 12), 0, 3.05, -len * 0.2), T(g, g.cyl(0.14, 0.14, 0.16, 12), 0, 1.5, len / 2 + 0.08, Math.PI / 2));
    b.add('glow_lamp', T(g, g.sphere(0.11, 10, 8), 0, 1.5, len / 2 + 0.18));
    b.light(0, 1.5, len / 2 + 1, 0xffc878, 24, 9, 0.06);
    b.col(-w / 2, 0, -len / 2, w / 2, 2.85, len / 2, 'wood');
    return b.done();
  },
  rail_track(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const len = o.len ?? 10;
    for (const sz of [-1, 1]) b.add('steel', T(g, g.box(len, 0.1, 0.07), 0, 0.13, sz * 0.72));
    for (let x = -len / 2 + 0.3; x < len / 2; x += 0.7) b.add('wood_dark', T(g, g.box(0.22, 0.08, 2.0), x, 0.04, 0));
    return b.done();
  },
};
