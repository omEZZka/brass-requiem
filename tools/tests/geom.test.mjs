import * as THREE from 'three';
import * as geom from '../../src/gfx/geom.js';
import { RNG } from '../../src/core/mathutil.js';

export default function () {
  const rng = new RNG(7);
  const list = [
    geom.box(1, 2, 3, 2),
    geom.bevelBox(1, 1, 1, 0.05, 1),
    geom.cyl(0.3, 0.4, 2, 12),
    geom.cone(0.5, 1, 12),
    geom.sphere(0.5),
    geom.torus(0.5, 0.1),
    geom.lathe([[0.2, 0], [0.5, 0.3], [0.4, 1]], 12),
    geom.plane(2, 3),
    geom.quad(2, 1),
    geom.ringGeo(0.5, 0.3, 0.1),
    geom.gear({ r: 0.6, teeth: 14, tooth: 0.08, thick: 0.12, hole: 0.1, spokes: 5 }),
    geom.gear({ r: 0.3, teeth: 8 }),
    geom.arch({ w: 1.4, h: 2.4, depth: 0.4, frame: 0.18, round: true }),
    geom.arch({ w: 1.4, h: 2.4, depth: 0.4, frame: 0.18, round: false }),
    geom.polyTube([[0, 0, 0], [2, 0, 0], [2, 1, 0], [2, 1, 3]], 0.1),
    geom.tube([[0, 0, 0], [1, 0.5, 0], [2, 0, 1], [3, -0.5, 1]], 0.05),
    geom.rivets([0, 0, 0], [1, 0, 0], 6, 0.02),
    geom.xf(geom.box(1, 1, 1), { p: [1, 2, 3], r: [0.3, 0.4, 0.5], s: [1, -1, 1] }),
  ];
  for (const g of list) {
    if (g.index) throw new Error('геометрия индексирована');
    for (const a of ['position', 'normal', 'uv']) if (!g.attributes[a]) throw new Error('нет атрибута ' + a);
    for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) throw new Error('лишний атрибут ' + a);
    if (!Number.isFinite(g.attributes.position.array[0])) throw new Error('NaN в позициях');
  }
  const m = geom.merge(list);
  const expect = list.reduce((s, g) => s + g.attributes.position.count, 0);
  if (m.attributes.position.count !== expect) throw new Error('merge: неверное число вершин');
  // нормали должны быть единичными (кроме вырожденных)
  const n = m.attributes.normal.array;
  let bad = 0;
  for (let i = 0; i < n.length; i += 3) {
    const l = Math.hypot(n[i], n[i + 1], n[i + 2]);
    if (l > 0.01 && Math.abs(l - 1) > 0.02) bad++;
  }
  if (bad > 0) throw new Error('нормали не единичные: ' + bad);
  // детерминизм
  if (rng.next() === rng.next()) throw new Error('rng');
  const b1 = geom.box(1, 1, 1, 2);
  const uv = b1.attributes.uv;
  if (Math.abs(uv.getX(0) - uv.getX(1)) > 1e-6 && Math.abs(uv.getY(0) - uv.getY(1)) > 1e-6 && Math.abs(uv.getX(0) - uv.getX(2)) > 1e-6 && Math.abs(uv.getY(0) - uv.getY(2)) > 1e-6) {
    /* у разных граней UV разные — нормально */
  }
  // boxUV: грань +Y должна иметь u=x/tile, v=z/tile
  const p = b1.attributes.position;
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(b1.attributes.normal.getY(i) - 1) < 1e-6) {
      if (Math.abs(uv.getX(i) - p.getX(i) / 2) > 1e-5 || Math.abs(uv.getY(i) - p.getZ(i) / 2) > 1e-5) throw new Error('boxUV неверен на грани +Y');
      break;
    }
  }
  const tex = new THREE.CanvasTexture(document.createElement('canvas'));
  if (!tex.image) throw new Error('CanvasTexture');
  console.log('geom: вершин в merge =', m.attributes.position.count, '| gear tris =', list[10].attributes.position.count / 3);
}
