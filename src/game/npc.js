import * as THREE from 'three';
import * as geom from '../gfx/geom.js';
import { T, builder } from '../world/props_arch.js';
import { dampAngle, wrapAngle, clamp } from '../core/mathutil.js';

const cache = new Map();
function cmat(hex, rough = 0.8) {
  const k = hex + '|' + rough;
  let m = cache.get(k);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: 0 });
    m.userData = { tile: 1, surface: 'cloth' };
    cache.set(k, m);
  }
  return m;
}

const DEF = { gender: 'm', height: 1.75, build: 0.4, skin: 0xd9a57e, hair: 0x3a2a1c, hairStyle: 'short', beard: false, hat: 'none', coat: 'jacket', coatColor: 0x4a3a2c, trousers: 0x2c2620, shoes: 0x1a1410, glasses: false, scarf: null, apron: false, mask: false, eyes: 'normal' };

export const NPC_LOOKS = {
  rat: { height: 1.68, build: 0.45, skin: 0xcfa07c, hair: 0xc8c4bc, hairStyle: 'bald', beard: true, glasses: true, coat: 'vest', coatColor: 0x5a4632, apron: true, trousers: 0x3a3028 },
  marika: { gender: 'f', height: 1.7, build: 0.35, skin: 0xd8a888, hair: 0x241a14, hairStyle: 'bun', hat: 'goggles', coat: 'jacket', coatColor: 0x4a2e1e, trousers: 0x2a221c, scarf: 0x7a2a1e },
  willem: { height: 1.86, build: 0.85, skin: 0xd6a07a, hair: 0xa8501e, hairStyle: 'short', hat: 'cap', coat: 'vest', coatColor: 0x3a342c, trousers: 0x2a2622 },
  klein: { gender: 'f', height: 1.64, build: 0.4, skin: 0xdcb094, hair: 0xb8b4ac, hairStyle: 'bun', glasses: true, coat: 'jacket', coatColor: 0x3c4a52, apron: true, trousers: 0x2c2a2a },
  krot: { height: 1.58, build: 0.4, skin: 0xc49a78, hair: 0x2a2018, hairStyle: 'hood', hat: 'goggles', coat: 'jacket', coatColor: 0x3a3a34, trousers: 0x2a2824, scarf: 0x5a4a32 },
  mimi: { gender: 'f', height: 1.15, build: 0.2, skin: 0xe0b494, hair: 0xb8602a, hairStyle: 'braids', coat: 'dress', coatColor: 0x7a3a3a, trousers: 0xe0d8c8, shoes: 0x3a2a20 },
  ilza: { gender: 'f', height: 1.64, build: 0.35, skin: 0xd4a484, hair: 0x4a3020, hairStyle: 'hood', coat: 'dress', coatColor: 0x4a5a4a, apron: true, trousers: 0x3a342c },
  schulz: { height: 1.74, build: 0.95, skin: 0xd0a080, hair: 0x2a2018, hairStyle: 'short', beard: true, hat: 'top', coat: 'long', coatColor: 0x2a2430, trousers: 0x242028 },
  ignis: { height: 1.84, build: 0.3, skin: 0xd8b49a, hair: 0xd8d4cc, hairStyle: 'long', beard: true, hat: 'top', glasses: true, coat: 'robe', coatColor: 0x2a3040, trousers: 0x1c1c22 },
  gardener: { height: 1.66, build: 0.35, skin: 0xc89a78, hair: 0xc0bcb4, hairStyle: 'short', hat: 'bowler', coat: 'jacket', coatColor: 0x4a4a34, apron: true, trousers: 0x3a3428 },
  worker_m: { height: 1.74, build: 0.55, skin: 0xcfa07c, hair: 0x3a2a1c, hairStyle: 'short', hat: 'cap', coat: 'vest', coatColor: 0x5a4a34, trousers: 0x3a3428 },
  worker_f: { gender: 'f', height: 1.64, build: 0.4, skin: 0xd8ac8c, hair: 0x5a3a20, hairStyle: 'bun', coat: 'dress', coatColor: 0x5a4a3a, apron: true, trousers: 0x3a342c },
  prisoner: { height: 1.72, build: 0.25, skin: 0xc8a088, hair: 0x2a2018, hairStyle: 'short', coat: 'jacket', coatColor: 0x6a6258, trousers: 0x5a544c },
  erasm: { height: 1.9, build: 0.3, skin: 0xb89a5c, hair: 0x8a7a4a, hairStyle: 'bald', coat: 'robe', coatColor: 0x3a3020, trousers: 0x2a2418, eyes: 'glow' },
  seraphim: { height: 1.8, build: 0.25, skin: 0xd8c8b0, hair: 0xe8e4dc, hairStyle: 'long', beard: true, coat: 'robe', coatColor: 0xd8d0c0, trousers: 0xc8c0b0 },
  volfart_human: { height: 1.95, build: 0.5, skin: 0xb89a5c, hair: 0x8a7a4a, hairStyle: 'short', hat: 'top', coat: 'long', coatColor: 0x1c1a22, trousers: 0x141218, mask: true, eyes: 'glow' },
};

export function createNPC(look, P) {
  const L = { ...DEF, ...(look || {}) };
  const s = L.height / 1.75;
  const child = L.height < 1.3;
  const b = builder({ mats: P.mats, geom: P.geom || geom });
  const g = b.g;
  const skin = cmat(L.skin, 0.6);
  const coat = cmat(L.coatColor, 0.85);
  const trou = cmat(L.trousers, 0.85);
  const shoe = cmat(L.shoes, 0.6);
  const hair = cmat(L.hair, 0.7);
  const legH = 0.84 * s;
  const tw = (0.19 + L.build * 0.08) * s;
  const torsoH = 0.56 * s;
  const y0 = legH;
  for (const sx of [-1, 1]) {
    b.add(trou, T(g, g.cyl(0.075 * s * (1 + L.build * 0.3), 0.06 * s, legH, 8), sx * 0.1 * s, legH / 2, 0));
    b.add(shoe, T(g, g.bevelBox(0.11 * s, 0.08 * s, 0.25 * s, 0.02), sx * 0.1 * s, 0.04 * s, 0.04 * s));
  }
  const long = L.coat === 'long' || L.coat === 'robe' || L.coat === 'dress';
  if (long) {
    const len = L.coat === 'dress' ? 0.08 * s : L.coat === 'robe' ? 0.04 * s : 0.34 * s;
    const wide = L.coat === 'dress' ? 0.36 * s : 0.3 * s;
    b.add(coat, T(g, g.lathe([[wide, len], [tw * 1.02, legH * 0.55], [tw * 0.98, legH + torsoH * 0.45], [tw * 1.12, legH + torsoH * 0.9], [tw * 0.5, legH + torsoH]], 14), 0, 0, 0, 0, 0, 0, [1, 1, 0.72]));
  } else {
    b.add(coat, T(g, g.lathe([[tw * 1.02, 0], [tw * 0.98, torsoH * 0.45], [tw * 1.12, torsoH * 0.9], [tw * 0.5, torsoH]], 14), 0, y0, 0, 0, 0, 0, [1, 1, 0.68]));
  }
  if (L.apron) b.add('canvas', T(g, g.box(tw * 1.7, torsoH * 1.15, 0.02), 0, y0 - 0.02 * s, tw * 0.74));
  b.add('leather', T(g, g.torus(tw * 1.02, 0.022 * s, 5, 16), 0, y0 + torsoH * 0.12, 0, Math.PI / 2, 0, 0, [1, 1, 0.7]));
  b.add('brass', T(g, g.bevelBox(0.05 * s, 0.045 * s, 0.02, 0.005), 0, y0 + torsoH * 0.12, tw * 0.74));
  if (L.scarf) b.add(cmat(L.scarf, 0.9), T(g, g.torus(tw * 0.55, 0.045 * s, 6, 14), 0, y0 + torsoH * 0.97, 0, Math.PI / 2));
  b.add(skin, T(g, g.cyl(0.045 * s, 0.05 * s, 0.1 * s, 8), 0, y0 + torsoH + 0.03 * s, 0));
  return finishNPC(b, L, { s, child, skin, coat, hair, tw, torsoH, y0 });
}

function push(b, obj) {
  (b.ud._dyn || (b.ud._dyn = [])).push(obj);
  return obj;
}

function finishNPC(b, L, c) {
  const { s, child, skin, coat, hair, tw, torsoH, y0 } = c;
  const g = b.g;
  const hs = s * (child ? 1.3 : 1);
  const head = new THREE.Group();
  head.position.set(0, y0 + torsoH + 0.14 * s, 0);
  head.userData.dynamic = true;
  const H = (mat, ...geos) => head.add(b.mesh(mat, g.merge(geos)));
  const hk = (x, y, z) => [x * hs, y * hs, z * hs];
  H(skin, g.sphere(0.105 * hs, 14, 12), T(g, g.sphere(0.018 * hs, 6, 5), ...hk(0, -0.01, 0.1)), T(g, g.sphere(0.022 * hs, 6, 5), ...hk(0.1, 0, 0)), T(g, g.sphere(0.022 * hs, 6, 5), ...hk(-0.1, 0, 0)));
  H(L.eyes === 'glow' ? 'glow_aether' : 'black', T(g, g.sphere(0.014 * hs, 6, 5), ...hk(0.036, 0.018, 0.092)), T(g, g.sphere(0.014 * hs, 6, 5), ...hk(-0.036, 0.018, 0.092)), T(g, g.box(0.04 * hs, 0.006 * hs, 0.01), ...hk(0, -0.05, 0.092)));
  const cap = T(g, g.sphere(0.112 * hs, 12, 8), ...hk(0, 0.03, -0.012), 0, 0, 0, [1, 0.75, 1]);
  const hg = [];
  if (L.hairStyle === 'short' || L.hairStyle === 'bun' || L.hairStyle === 'braids' || L.hairStyle === 'long') hg.push(cap);
  if (L.hairStyle === 'long') hg.push(T(g, g.box(0.2 * hs, 0.22 * hs, 0.07 * hs), ...hk(0, -0.07, -0.07)));
  if (L.hairStyle === 'bun') hg.push(T(g, g.sphere(0.05 * hs, 8, 6), ...hk(0, 0.07, -0.1)));
  if (L.hairStyle === 'braids') hg.push(T(g, g.cyl(0.022 * hs, 0.016 * hs, 0.2 * hs, 6), ...hk(0.09, -0.12, -0.02)), T(g, g.cyl(0.022 * hs, 0.016 * hs, 0.2 * hs, 6), ...hk(-0.09, -0.12, -0.02)));
  if (L.hairStyle !== 'bald') H(hair, ...hg);
  if (L.hairStyle === 'hood') H(coat, T(g, g.sphere(0.128 * hs, 12, 10), ...hk(0, 0.012, -0.036)));
  if (L.beard) H(hair, T(g, g.sphere(0.07 * hs, 8, 6), ...hk(0, -0.075, 0.045), 0, 0, 0, [1, 1.1, 0.8]), T(g, g.box(0.06 * hs, 0.014 * hs, 0.014 * hs), ...hk(0, -0.035, 0.1)), T(g, g.box(0.035 * hs, 0.008 * hs, 0.01), ...hk(0.036, 0.042, 0.095)), T(g, g.box(0.035 * hs, 0.008 * hs, 0.01), ...hk(-0.036, 0.042, 0.095)));
  const dark = 'fabric_dark';
  if (L.hat === 'top') H(dark, T(g, g.cyl(0.1 * hs, 0.105 * hs, 0.17 * hs, 14), ...hk(0, 0.17, 0)), T(g, g.cyl(0.17 * hs, 0.17 * hs, 0.015 * hs, 16), ...hk(0, 0.085, 0)));
  if (L.hat === 'bowler') H(dark, T(g, g.sphere(0.115 * hs, 12, 8), ...hk(0, 0.09, 0), 0, 0, 0, [1, 0.8, 1]), T(g, g.cyl(0.16 * hs, 0.16 * hs, 0.015 * hs, 16), ...hk(0, 0.075, 0)));
  if (L.hat === 'cap') H(dark, T(g, g.cyl(0.112 * hs, 0.115 * hs, 0.06 * hs, 14), ...hk(0, 0.1, 0)), T(g, g.box(0.14 * hs, 0.012 * hs, 0.08 * hs), ...hk(0, 0.075, 0.12)));
  if (L.hat === 'goggles') {
    H('leather', T(g, g.torus(0.108 * hs, 0.014 * hs, 5, 16), ...hk(0, 0.05, 0), Math.PI / 2));
    H('brass', T(g, g.ringGeo(0.03 * hs, 0.022 * hs, 0.02 * hs, 12), ...hk(0.04, 0.062, 0.1)), T(g, g.ringGeo(0.03 * hs, 0.022 * hs, 0.02 * hs, 12), ...hk(-0.04, 0.062, 0.1)));
  }
  if (L.glasses) H('brass', T(g, g.torus(0.024 * hs, 0.004 * hs, 5, 12), ...hk(0.036, 0.018, 0.105)), T(g, g.torus(0.024 * hs, 0.004 * hs, 5, 12), ...hk(-0.036, 0.018, 0.105)), T(g, g.box(0.03 * hs, 0.004 * hs, 0.004), ...hk(0, 0.02, 0.108)));
  if (L.mask) H('brass_polished', T(g, g.bevelBox(0.16 * hs, 0.2 * hs, 0.02, 0.01), ...hk(0, 0, 0.1)));
  push(b, head);
  const sleeve = L.coat === 'vest' ? 'white' : coat;
  const arms = [];
  for (const sx of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(sx * (tw * 1.05 + 0.03 * s), y0 + torsoH * 0.86, 0);
    arm.rotation.z = sx * 0.08;
    arm.userData.dynamic = true;
    const ar = 0.05 * s * (1 + L.build * 0.3);
    arm.add(b.mesh(sleeve, T(g, g.cyl(ar, ar * 0.85, 0.6 * s, 8), 0, -0.3 * s, 0)));
    arm.add(b.mesh(skin, T(g, g.sphere(0.045 * s, 8, 6), 0, -0.63 * s, 0)));
    arms.push(arm);
    push(b, arm);
  }
  const grp = b.done();
  let t = Math.random() * 10;
  let hy = 0;
  let ax = 0;
  grp.userData.height = L.height;
  grp.userData.setTalking = () => {};
  grp.userData.update = (dt, pp, talking) => {
    t += dt;
    const dx = pp.x - grp.position.x;
    const dz = pp.z - grp.position.z;
    const d = Math.hypot(dx, dz);
    const near = d < 7;
    const rel = wrapAngle(Math.atan2(dx, dz) - grp.rotation.y);
    hy = dampAngle(hy, near ? clamp(rel, -1.15, 1.15) : 0, 5, dt);
    head.rotation.y = hy;
    head.rotation.x = near ? clamp(-Math.atan2(pp.y + 1.6 - grp.position.y - head.position.y, d), -0.4, 0.4) : 0;
    grp.scale.y = 1 + Math.sin(t * 1.6) * 0.004;
    ax = dampAngle(ax, talking ? -0.55 + Math.sin(t * 3.1) * 0.35 : Math.sin(t * 0.9) * 0.04, 6, dt);
    arms[1].rotation.x = ax;
    arms[0].rotation.x = talking ? -0.2 + Math.sin(t * 2.3 + 1) * 0.15 : -ax;
  };
  return grp;
}
