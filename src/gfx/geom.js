
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TAU } from '../core/mathutil.js';

const _v = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _m = new THREE.Matrix4();
const _up = new THREE.Vector3(0, 1, 0);

export function boxUV(geo, tile = 1) {
  const pos = geo.attributes.position;
  const nor = geo.attributes.normal;
  let uv = geo.attributes.uv;
  if (!uv) {
    uv = new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2);
    geo.setAttribute('uv', uv);
  }
  const inv = 1 / tile;
  for (let i = 0; i < pos.count; i++) {
    const ax = Math.abs(nor.getX(i));
    const ay = Math.abs(nor.getY(i));
    const az = Math.abs(nor.getZ(i));
    let u;
    let v;
    if (ax >= ay && ax >= az) {
      u = pos.getZ(i);
      v = pos.getY(i);
    } else if (ay >= az) {
      u = pos.getX(i);
      v = pos.getZ(i);
    } else {
      u = pos.getX(i);
      v = pos.getY(i);
    }
    uv.setXY(i, u * inv, v * inv);
  }
  uv.needsUpdate = true;
  return geo;
}

export function scaleUV(geo, su, sv = su) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  uv.needsUpdate = true;
  return geo;
}

export function prep(geo, tile = 0) {
  let g = geo.index ? geo.toNonIndexed() : geo;
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) {
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  }
  for (const k of Object.keys(g.attributes)) {
    if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
  }
  g.morphAttributes = {};
  if (tile > 0) boxUV(g, tile);
  return g;
}

export function merge(list) {
  const gs = list.filter(Boolean).map((g) => prep(g));
  let total = 0;
  for (const g of gs) total += g.attributes.position.count;
  const pos = new Float32Array(total * 3);
  const nor = new Float32Array(total * 3);
  const uv = new Float32Array(total * 2);
  let o = 0;
  for (const g of gs) {
    const n = g.attributes.position.count;
    pos.set(g.attributes.position.array.subarray(0, n * 3), o * 3);
    nor.set(g.attributes.normal.array.subarray(0, n * 3), o * 3);
    uv.set(g.attributes.uv.array.subarray(0, n * 2), o * 2);
    o += n;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.computeBoundingBox();
  out.computeBoundingSphere();
  return out;
}

export function xf(geo, { p, r, s } = {}) {
  const sc = s === undefined ? [1, 1, 1] : typeof s === 'number' ? [s, s, s] : s;
  const e = new THREE.Euler(r ? r[0] : 0, r ? r[1] : 0, r ? r[2] : 0, 'XYZ');
  _m.compose(
    new THREE.Vector3(p ? p[0] : 0, p ? p[1] : 0, p ? p[2] : 0),
    _q.setFromEuler(e),
    new THREE.Vector3(sc[0], sc[1], sc[2]),
  );
  geo.applyMatrix4(_m);
  if (sc[0] * sc[1] * sc[2] < 0) {

    const g = geo.index ? geo.toNonIndexed() : geo;
    for (const name of ['position', 'normal', 'uv']) {
      const a = g.attributes[name];
      const n = a.itemSize;
      const arr = a.array;
      for (let i = 0; i < a.count; i += 3) {
        for (let k = 0; k < n; k++) {
          const t = arr[(i + 1) * n + k];
          arr[(i + 1) * n + k] = arr[(i + 2) * n + k];
          arr[(i + 2) * n + k] = t;
        }
      }
    }
  }
  return geo;
}

export function box(w, h, d, tile = 1) {
  return prep(new THREE.BoxGeometry(w, h, d), tile);
}

export function bevelBox(w, h, d, bevel = 0.02, tile = 1, seg = 2) {
  const b = Math.min(bevel, Math.min(w, h, d) * 0.49);
  return prep(new RoundedBoxGeometry(w, h, d, seg, b), tile);
}

export function cyl(rTop, rBot, h, seg = 16, tile = 1, open = false) {
  const g = new THREE.CylinderGeometry(rTop, rBot, h, seg, 1, open);
  const circ = TAU * Math.max(rTop, rBot);
  scaleUV(g, Math.max(1, Math.round(circ / tile)), h / tile);
  return prep(g);
}

export function cone(r, h, seg = 16, tile = 1) {
  const g = new THREE.ConeGeometry(r, h, seg);
  scaleUV(g, Math.max(1, Math.round((TAU * r) / tile)), h / tile);
  return prep(g);
}

export function sphere(r, ws = 16, hs = 12, tile = 1) {
  const g = new THREE.SphereGeometry(r, ws, hs);
  scaleUV(g, Math.max(1, Math.round((TAU * r) / tile)), (Math.PI * r) / tile);
  return prep(g);
}

export function torus(R, r, rs = 8, ts = 20, tile = 1, arc = TAU) {
  const g = new THREE.TorusGeometry(R, r, rs, ts, arc);
  scaleUV(g, Math.max(1, Math.round((TAU * R) / tile)), (TAU * r) / tile);
  return prep(g);
}

export function lathe(profile, seg = 20, tile = 1) {
  const pts = profile.map((p) => new THREE.Vector2(Math.max(p[0], 0.0001), p[1]));
  const g = new THREE.LatheGeometry(pts, seg);
  let rmax = 0;
  for (const p of profile) rmax = Math.max(rmax, p[0]);
  scaleUV(g, Math.max(1, Math.round((TAU * rmax) / tile)), 1 / tile);
  return prep(g);
}

export function plane(w, d, tile = 1) {
  const g = new THREE.PlaneGeometry(w, d);
  g.rotateX(-Math.PI / 2);
  return prep(g, tile);
}

export function quad(w, h, tile = 1) {
  return prep(new THREE.PlaneGeometry(w, h), tile);
}

export function ringGeo(rOuter, rInner, thick, seg = 24, tile = 1) {
  const s = new THREE.Shape();
  s.absarc(0, 0, rOuter, 0, TAU, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, rInner, 0, TAU, true);
  s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false, curveSegments: seg });
  g.translate(0, 0, -thick / 2);
  return prep(g, tile);
}

export function gear({ r = 0.5, teeth = 12, tooth = 0.08, thick = 0.1, hole = 0.08, spokes = 0, bevel = 0.008, tile = 1 } = {}) {
  const rRoot = r - tooth;
  const rMid = r - tooth * 0.35;
  const s = new THREE.Shape();
  const step = TAU / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const pt = (rr, da) => [Math.cos(a + da) * rr, Math.sin(a + da) * rr];
    const p0 = pt(rRoot, -0.3 * step);
    const p1 = pt(r, -0.16 * step);
    const p2 = pt(r, 0.16 * step);
    const p3 = pt(rRoot, 0.3 * step);
    if (i === 0) s.moveTo(p0[0], p0[1]);
    else s.lineTo(p0[0], p0[1]);
    s.lineTo(p1[0], p1[1]);
    s.lineTo(p2[0], p2[1]);
    s.lineTo(p3[0], p3[1]);
  }
  s.closePath();
  if (hole > 0) {
    const h = new THREE.Path();
    h.absarc(0, 0, hole, 0, TAU, true);
    s.holes.push(h);
  }
  if (spokes > 0) {
    const rIn = Math.max(hole * 1.6, r * 0.22);
    const rOut = rRoot * 0.78;
    const gap = TAU / spokes;
    for (let i = 0; i < spokes; i++) {
      const a0 = i * gap + gap * 0.16;
      const a1 = (i + 1) * gap - gap * 0.16;
      const h = new THREE.Path();
      h.moveTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
      h.absarc(0, 0, rOut, a0, a1, false);
      h.lineTo(Math.cos(a1) * rIn, Math.sin(a1) * rIn);
      h.absarc(0, 0, rIn, a1, a0, true);
      s.holes.push(h);
    }
  }
  const b = Math.min(bevel, thick * 0.3);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: thick - b * 2,
    bevelEnabled: b > 0,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 1,
    curveSegments: Math.max(8, Math.round(r * 24)),
  });
  g.translate(0, 0, -(thick - b * 2) / 2);
  g.computeVertexNormals();
  void rMid;
  return prep(g, tile);
}

export function arch({ w = 1.4, h = 2.4, depth = 0.4, frame = 0.18, round = true, tile = 1 } = {}) {
  const hw = w / 2;
  const f = frame;
  const s = new THREE.Shape();
  const yArc = round ? h - hw : h;
  s.moveTo(-hw - f, 0);
  s.lineTo(-hw - f, yArc);
  if (round) s.absarc(0, yArc, hw + f, Math.PI, 0, true);
  else {
    s.lineTo(-hw - f, h + f);
    s.lineTo(hw + f, h + f);
  }
  s.lineTo(hw + f, yArc);
  s.lineTo(hw + f, 0);
  s.lineTo(hw, 0);
  s.lineTo(hw, yArc);
  if (round) s.absarc(0, yArc, hw, 0, Math.PI, false);
  else {
    s.lineTo(hw, h);
    s.lineTo(-hw, h);
  }
  s.lineTo(-hw, yArc);
  s.lineTo(-hw, 0);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 14 });
  g.translate(0, 0, -depth / 2);
  g.computeVertexNormals();
  return prep(g, tile);
}

export function segTube(a, b, radius, seg = 10, tile = 1) {
  const va = new THREE.Vector3(a[0], a[1], a[2]);
  const vb = new THREE.Vector3(b[0], b[1], b[2]);
  const len = va.distanceTo(vb);
  const g = new THREE.CylinderGeometry(radius, radius, len, seg, 1, true);
  scaleUV(g, Math.max(1, Math.round((TAU * radius) / tile)), len / tile);
  _q.setFromUnitVectors(_up, _v.copy(vb).sub(va).normalize());
  _m.compose(va.clone().add(vb).multiplyScalar(0.5), _q, new THREE.Vector3(1, 1, 1));
  g.applyMatrix4(_m);
  return prep(g);
}

export function polyTube(points, radius, seg = 10, tile = 1, caps = true) {
  const parts = [];
  for (let i = 0; i < points.length - 1; i++) parts.push(segTube(points[i], points[i + 1], radius, seg, tile));
  for (let i = 1; i < points.length - 1; i++) {
    parts.push(xf(sphere(radius * 1.02, seg, Math.max(6, seg >> 1), tile), { p: points[i] }));
  }
  if (caps && points.length > 1) {
    const s = sphere(radius, seg, 6, tile);
    parts.push(xf(s, { p: points[0] }));
    parts.push(xf(sphere(radius, seg, 6, tile), { p: points[points.length - 1] }));
  }
  return merge(parts);
}

export function tube(points, radius, seg = 10, tile = 1) {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
    false,
    'catmullrom',
    0.5,
  );
  const g = new THREE.TubeGeometry(curve, Math.max(8, points.length * 8), radius, seg, false);
  const len = curve.getLength();
  scaleUV(g, Math.max(1, Math.round((TAU * radius) / tile)), len / tile);
  return prep(g);
}

export function rivets(a, b, count, r = 0.015, normal = [0, 0, 1]) {
  const parts = [];
  const n = new THREE.Vector3(normal[0], normal[1], normal[2]).normalize();
  _q.setFromUnitVectors(_up, n);
  const base = sphere(r, 6, 4, 0.2);
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const g = base.clone();
    _m.compose(
      new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t),
      _q,
      new THREE.Vector3(1, 1, 1),
    );
    g.applyMatrix4(_m);
    parts.push(g);
  }
  return merge(parts);
}
