import * as THREE from 'three';
import { T, builder } from '../world/props_arch.js';

function limb(b, mat, geos, x, y, z) {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  grp.userData.dynamic = true;
  grp.add(b.mesh(mat, b.g.merge(geos)));
  return grp;
}

function base(b, parts) {
  const grp = b.done();
  for (const p of parts) grp.add(p);
  return { group: grp, parts };
}

export function buildEnemyModel(type, P) {
  const b = builder(P);
  const g = b.g;
  if (type === 'drone') {
    b.add('brass_dark', T(g, g.sphere(0.28, 14, 10), 0, 0, 0, 0, 0, 0, [1, 0.7, 1.2]));
    b.add('iron', T(g, g.cyl(0.04, 0.05, 0.36, 8), 0, -0.12, 0.24, Math.PI / 2), T(g, g.cyl(0.02, 0.02, 0.5, 6), 0, 0.02, 0, 0, 0, Math.PI / 2), T(g, g.cyl(0.02, 0.02, 0.5, 6), 0, 0.02, 0, Math.PI / 2, 0, 0));
    b.add('glow_red', T(g, g.sphere(0.07, 8, 6), 0, 0.02, 0.3));
    b.add('copper', T(g, g.cyl(0.05, 0.05, 0.14, 8), 0, 0.2, -0.05));
    const rot = [];
    for (const [x, z] of [[0.26, 0.26], [-0.26, 0.26], [0.26, -0.26], [-0.26, -0.26]]) {
      const r = limb(b, 'steel_dark', [T(g, g.box(0.34, 0.012, 0.04), 0, 0, 0), T(g, g.box(0.04, 0.012, 0.34), 0, 0, 0)], x, 0.1, z);
      rot.push(r);
    }
    const m = base(b, rot);
    m.rotors = rot;
    return m;
  }
  if (type === 'hound') {
    b.add('brass', T(g, g.bevelBox(0.34, 0.34, 0.9, 0.05), 0, 0.62, 0), T(g, g.bevelBox(0.26, 0.24, 0.34, 0.04), 0, 0.78, 0.55));
    b.add('steel_dark', T(g, g.bevelBox(0.22, 0.06, 0.24, 0.01), 0, 0.66, 0.72), T(g, g.cyl(0.03, 0.03, 0.3, 6), 0, 0.8, -0.5, 0.6));
    b.add('glow_red', T(g, g.sphere(0.035, 6, 5), 0.09, 0.84, 0.7), T(g, g.sphere(0.035, 6, 5), -0.09, 0.84, 0.7));
    b.add('copper', T(g, g.gear({ r: 0.13, teeth: 10, thick: 0.04, hole: 0.03 }), 0, 0.8, -0.2, 0, Math.PI / 2));
    const legs = [];
    for (const [x, z] of [[0.16, 0.32], [-0.16, 0.32], [0.16, -0.32], [-0.16, -0.32]]) legs.push(limb(b, 'brass_dark', [T(g, g.cyl(0.04, 0.05, 0.5, 6), 0, -0.25, 0), T(g, g.bevelBox(0.09, 0.05, 0.14, 0.01), 0, -0.5, 0.03)], x, 0.52, z));
    const m = base(b, legs);
    m.legs = legs;
    return m;
  }
  if (type === 'sentry') {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      b.add('iron', T(g, g.cyl(0.03, 0.04, 1.0, 6), Math.cos(a) * 0.3, 0.45, Math.sin(a) * 0.3, Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5));
    }
    b.add('brass_dark', T(g, g.cyl(0.14, 0.18, 0.2, 10), 0, 0.95, 0));
    const head = limb(b, 'brass', [T(g, g.bevelBox(0.3, 0.26, 0.42, 0.04), 0, 0.06, 0), T(g, g.cyl(0.04, 0.045, 0.5, 8), 0, 0.04, 0.4, Math.PI / 2)], 0, 1.12, 0);
    const eye = limb(b, 'glow_red', [T(g, g.sphere(0.05, 8, 6), 0, 0, 0)], 0, 1.24, 0.2);
    head.add(eye);
    return base(b, [head]);
  }
  if (type === 'heavy') {
    b.add('brass_dark', T(g, g.bevelBox(1.0, 1.0, 0.7, 0.08), 0, 1.5, 0), T(g, g.bevelBox(0.7, 0.4, 0.5, 0.06), 0, 0.9, 0));
    b.add('brass', T(g, g.sphere(0.3, 12, 10), 0.62, 1.95, 0), T(g, g.sphere(0.3, 12, 10), -0.62, 1.95, 0), T(g, g.sphere(0.2, 12, 10), 0, 2.25, 0.05));
    b.add('glow_red', T(g, g.sphere(0.06, 8, 6), 0, 2.27, 0.2));
    b.add('glow_ember', T(g, g.box(0.5, 0.34, 0.03), 0, 1.45, 0.36));
    b.add('iron', T(g, g.bevelBox(0.6, 0.44, 0.04, 0.01), 0, 1.45, 0.34));
    for (let i = 0; i < 4; i++) b.add('iron', T(g, g.box(0.03, 0.36, 0.03), -0.2 + i * 0.133, 1.45, 0.38));
    b.add('iron', T(g, g.cyl(0.09, 0.1, 0.7, 10), 0.3, 2.4, -0.25), T(g, g.cyl(0.07, 0.08, 0.6, 10), -0.3, 2.35, -0.25));
    b.add('glow_amber', T(g, g.sphere(0.16, 10, 8), 0, 1.6, -0.4));
    b.add('copper', T(g, g.torus(0.2, 0.03, 6, 14), 0, 1.6, -0.42));
    const legs = [limb(b, 'brass_dark', [T(g, g.cyl(0.16, 0.2, 0.75, 10), 0, -0.37, 0), T(g, g.bevelBox(0.36, 0.14, 0.5, 0.03), 0, -0.72, 0.05)], 0.3, 0.76, 0), limb(b, 'brass_dark', [T(g, g.cyl(0.16, 0.2, 0.75, 10), 0, -0.37, 0), T(g, g.bevelBox(0.36, 0.14, 0.5, 0.03), 0, -0.72, 0.05)], -0.3, 0.76, 0)];
    const armL = limb(b, 'brass', [T(g, g.cyl(0.15, 0.17, 0.8, 10), 0, -0.4, 0), T(g, g.bevelBox(0.4, 0.4, 0.4, 0.06), 0, -0.95, 0)], -0.72, 1.9, 0);
    const armR = limb(b, 'iron', [T(g, g.cyl(0.2, 0.22, 0.9, 12), 0, -0.45, 0), T(g, g.cyl(0.13, 0.15, 0.7, 12), 0, -0.95, 0.25, Math.PI / 2), T(g, g.torus(0.16, 0.03, 6, 14), 0, -0.95, 0.58)], 0.72, 1.9, 0);
    const m = base(b, [...legs, armL, armR]);
    m.legs = legs;
    m.armL = armL;
    m.armR = armR;
    return m;
  }
  if (type === 'boss_volfart') {
    b.add('brass_polished', T(g, g.lathe([[0.42, 0], [0.36, 0.7], [0.3, 1.2], [0.34, 1.5], [0.2, 1.62]], 14), 0, 0.1, 0));
    b.add('brass_dark', T(g, g.bevelBox(0.72, 0.5, 0.4, 0.06), 0, 1.75, 0), T(g, g.sphere(0.22, 12, 10), 0.46, 1.95, 0), T(g, g.sphere(0.22, 12, 10), -0.46, 1.95, 0));
    b.add('brass_polished', T(g, g.sphere(0.2, 14, 12), 0, 2.25, 0), T(g, g.bevelBox(0.3, 0.34, 0.05, 0.02), 0, 2.24, 0.17));
    b.add('glow_aether', T(g, g.sphere(0.035, 8, 6), 0.07, 2.3, 0.2), T(g, g.sphere(0.035, 8, 6), -0.07, 2.3, 0.2), T(g, g.sphere(0.09, 10, 8), 0, 1.75, 0.21));
    b.add('gold', T(g, g.gear({ r: 0.26, teeth: 14, thick: 0.03, hole: 0.12 }), 0, 2.46, -0.04));
    b.add('fabric_dark', T(g, g.box(0.9, 1.7, 0.04), 0, 1.25, -0.26, 0.08));
    b.add('iron', T(g, g.cyl(0.1, 0.1, 0.6, 10), 0.2, 2.6, -0.2));
    const legs = [limb(b, 'brass_dark', [T(g, g.cyl(0.1, 0.12, 0.9, 8), 0, -0.45, 0)], 0.16, 0.95, 0), limb(b, 'brass_dark', [T(g, g.cyl(0.1, 0.12, 0.9, 8), 0, -0.45, 0)], -0.16, 0.95, 0)];
    const armL = limb(b, 'brass_polished', [T(g, g.cyl(0.08, 0.09, 0.8, 8), 0, -0.4, 0), T(g, g.box(0.03, 0.7, 0.14), 0, -1.0, 0.08)], -0.52, 1.95, 0);
    const armR = limb(b, 'brass_dark', [T(g, g.cyl(0.09, 0.1, 0.8, 8), 0, -0.4, 0), T(g, g.cyl(0.11, 0.13, 0.7, 10), 0, -0.9, 0.2, Math.PI / 2)], 0.52, 1.95, 0);
    const m = base(b, [...legs, armL, armR]);
    m.legs = legs;
    m.armL = armL;
    m.armR = armR;
    return m;
  }
  b.add('brass', T(g, g.bevelBox(0.5, 0.56, 0.3, 0.04), 0, 1.16, 0), T(g, g.sphere(0.15, 12, 10), 0, 1.64, 0), T(g, g.cyl(0.16, 0.17, 0.05, 12), 0, 1.75, 0));
  b.add('brass_dark', T(g, g.cyl(0.2, 0.24, 0.2, 12), 0, 0.82, 0), T(g, g.cyl(0.06, 0.07, 0.18, 8), 0, 1.48, 0));
  b.add('copper', T(g, g.gear({ r: 0.14, teeth: 10, thick: 0.05, hole: 0.03 }), 0, 1.2, 0.16));
  b.add('iron', T(g, g.cyl(0.045, 0.045, 0.32, 8), 0.18, 1.62, -0.12), T(g, g.cyl(0.03, 0.03, 0.22, 6), -0.18, 1.58, -0.12));
  b.add('glow_red', T(g, g.sphere(0.045, 8, 6), 0, 1.65, 0.13));
  const legs = [limb(b, 'brass_dark', [T(g, g.cyl(0.07, 0.085, 0.78, 8), 0, -0.39, 0), T(g, g.bevelBox(0.16, 0.08, 0.26, 0.02), 0, -0.76, 0.04)], 0.13, 0.8, 0), limb(b, 'brass_dark', [T(g, g.cyl(0.07, 0.085, 0.78, 8), 0, -0.39, 0), T(g, g.bevelBox(0.16, 0.08, 0.26, 0.02), 0, -0.76, 0.04)], -0.13, 0.8, 0)];
  const armL = limb(b, 'brass', [T(g, g.cyl(0.06, 0.07, 0.62, 8), 0, -0.31, 0), T(g, g.bevelBox(0.12, 0.14, 0.12, 0.02), 0, -0.66, 0)], -0.33, 1.38, 0);
  const armR = limb(b, 'steel', [T(g, g.cyl(0.06, 0.07, 0.62, 8), 0, -0.31, 0), T(g, g.box(0.03, 0.5, 0.1), 0, -0.86, 0.04)], 0.33, 1.38, 0);
  const m = base(b, [...legs, armL, armR]);
  m.legs = legs;
  m.armL = armL;
  m.armR = armR;
  return m;
}
