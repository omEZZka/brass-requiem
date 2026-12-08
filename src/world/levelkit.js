import * as THREE from 'three';
import * as geom from '../gfx/geom.js';

const LIGHT_K = 0.3;
const V = new THREE.Vector3();
const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const S = new THREE.Vector3();
const E = new THREE.Euler();

export class LevelKit {
  constructor({ mats, physics, particles, lights, audio, props }) {
    this.mats = mats;
    this.physics = physics;
    this.particles = particles;
    this.lights = lights;
    this.audio = audio;
    this.props = props;
    this.root = new THREE.Group();
    this.root.name = 'level';
    this.buffers = new Map();
    this.colliders = [];
    this.animators = [];
    this.emitters = [];
    this.lightHandles = [];
    this.bounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
    this.chunk = 24;
    this.tris = 0;
    this.boxes = 0;
  }

  begin(opts = {}) {
    this.dispose();
    this.chunk = opts.chunkSize || 24;
  }

  _grow(x, y, z) {
    const b = this.bounds;
    if (x < b.min[0]) b.min[0] = x;
    if (y < b.min[1]) b.min[1] = y;
    if (z < b.min[2]) b.min[2] = z;
    if (x > b.max[0]) b.max[0] = x;
    if (y > b.max[1]) b.max[1] = y;
    if (z > b.max[2]) b.max[2] = z;
  }

  _buf(mat, x, z, shadow) {
    const k = `${mat.uuid}|${Math.floor(x / this.chunk)}|${Math.floor(z / this.chunk)}|${shadow ? 1 : 0}`;
    let b = this.buffers.get(k);
    if (!b) {
      b = { mat, pos: [], nor: [], uv: [], shadow };
      this.buffers.set(k, b);
    }
    return b;
  }

  _mat(name) {
    const m = this.mats.get(name);
    return m || this.mats.get('iron');
  }

  _collide(x0, y0, z0, x1, y1, z1, surface, opts = {}) {
    if (opts.collide === false || !this.physics) return null;
    const c = this.physics.addBox({
      min: [x0, y0, z0],
      max: [x1, y1, z1],
      solid: opts.solid !== false,
      bullets: opts.bullets !== false,
      sight: opts.sight !== false,
      surface: opts.surface || surface || 'stone',
      tag: opts.tag || null,
    });
    this.colliders.push(c);
    return c;
  }

  box(x, y, z, w, h, d, mat, opts = {}) {
    const m = this._mat(mat);
    const tile = m.userData.tile || 1;
    const x0 = x - w / 2;
    const x1 = x + w / 2;
    const y0 = y;
    const y1 = y + h;
    const z0 = z - d / 2;
    const z1 = z + d / 2;
    const b = this._buf(m, x, z, opts.castShadow !== false);
    const P = b.pos;
    const N = b.nor;
    const U = b.uv;
    const inv = 1 / tile;
    const quad = (ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, nx, ny, nz, ua, ub, va, vb) => {
      P.push(ax, ay, az, bx, by, bz, cx, cy, cz, ax, ay, az, cx, cy, cz, dx, dy, dz);
      for (let i = 0; i < 6; i++) N.push(nx, ny, nz);
      U.push(ua, va, ub, va, ub, vb, ua, va, ub, vb, ua, vb);
    };
    const r = opts.uvRot;
    if (!r) {
      quad(x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1, 1, 0, 0, z1 * inv, z0 * inv, y0 * inv, y1 * inv);
      quad(x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0, -1, 0, 0, z0 * inv, z1 * inv, y0 * inv, y1 * inv);
      quad(x0, y1, z1, x1, y1, z1, x1, y1, z0, x0, y1, z0, 0, 1, 0, x0 * inv, x1 * inv, z1 * inv, z0 * inv);
      quad(x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1, 0, -1, 0, x0 * inv, x1 * inv, z0 * inv, z1 * inv);
      quad(x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1, 0, 0, 1, x0 * inv, x1 * inv, y0 * inv, y1 * inv);
      quad(x1, y0, z0, x0, y0, z0, x0, y1, z0, x1, y1, z0, 0, 0, -1, x1 * inv, x0 * inv, y0 * inv, y1 * inv);
    } else {
      quad(x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1, 1, 0, 0, y0 * inv, y1 * inv, z1 * inv, z0 * inv);
      quad(x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0, -1, 0, 0, y0 * inv, y1 * inv, z0 * inv, z1 * inv);
      quad(x0, y1, z1, x1, y1, z1, x1, y1, z0, x0, y1, z0, 0, 1, 0, z1 * inv, z0 * inv, x0 * inv, x1 * inv);
      quad(x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1, 0, -1, 0, z0 * inv, z1 * inv, x0 * inv, x1 * inv);
      quad(x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1, 0, 0, 1, y0 * inv, y1 * inv, x0 * inv, x1 * inv);
      quad(x1, y0, z0, x0, y0, z0, x0, y1, z0, x1, y1, z0, 0, 0, -1, y0 * inv, y1 * inv, x1 * inv, x0 * inv);
    }
    this.tris += 12;
    this.boxes++;
    this._grow(x0, y0, z0);
    this._grow(x1, y1, z1);
    return this._collide(x0, y0, z0, x1, y1, z1, m.userData.surface, opts);
  }

  wall(x1, z1, x2, z2, y, h, thick, mat, opts = {}) {
    if (Math.abs(x2 - x1) >= Math.abs(z2 - z1)) {
      const xa = Math.min(x1, x2);
      const xb = Math.max(x1, x2);
      return this.box((xa + xb) / 2, y, z1, xb - xa, h, thick, mat, opts);
    }
    const za = Math.min(z1, z2);
    const zb = Math.max(z1, z2);
    return this.box(x1, y, (za + zb) / 2, thick, h, zb - za, mat, opts);
  }

  floor(x, z, w, d, y, mat, opts = {}) {
    return this.box(x, y - 0.3, z, w, 0.3, d, mat, opts);
  }

  mesh(geometry, mat, matrix, opts = {}) {
    const m = this._mat(mat);
    const g = geom.prep(geometry);
    if (matrix) g.applyMatrix4(matrix);
    g.computeBoundingBox();
    const bb = g.boundingBox;
    const cx = (bb.min.x + bb.max.x) / 2;
    const cz = (bb.min.z + bb.max.z) / 2;
    this._append(g, m, cx, cz, opts.castShadow !== false);
    if (opts.collider) {
      const c = opts.collider;
      this._collide(c.min[0], c.min[1], c.min[2], c.max[0], c.max[1], c.max[2], m.userData.surface, opts);
    }
    g.dispose();
  }

  _append(g, m, cx, cz, shadow) {
    const b = this._buf(m, cx, cz, shadow);
    const p = g.attributes.position.array;
    const n = g.attributes.normal.array;
    const u = g.attributes.uv.array;
    const cnt = g.attributes.position.count;
    for (let i = 0; i < cnt * 3; i++) {
      b.pos.push(p[i]);
      b.nor.push(n[i]);
    }
    for (let i = 0; i < cnt * 2; i++) b.uv.push(u[i]);
    this.tris += cnt / 3;
  }

  room(spec) {
    const {
      x, z, y = 0, w, d, h = 4,
      floor = 'stone_blocks', wall = 'brick_red', ceil = 'wood_dark',
      wainscot = null, baseboard = true, cornice = false, beams = false,
      thick = 0.3, doors = [], windows = [], omit = [],
      noFloor = false, noCeil = false, floorHoles = [], name = '',
    } = spec;
    const x0 = x - w / 2;
    const x1 = x + w / 2;
    const z0 = z - d / 2;
    const z1 = z + d / 2;
    const out = { name, min: [x0, y, z0], max: [x1, y + h, z1], center: [x, y + h / 2, z], doors: { n: [], s: [], e: [], w: [] }, windows: { n: [], s: [], e: [], w: [] } };
    out.inside = (p) => p.x >= x0 && p.x <= x1 && p.z >= z0 && p.z <= z1 && p.y >= y - 0.5 && p.y <= y + h + 0.5;
    if (!noFloor) {
      const fw = w + thick * 2;
      const fd = d + thick * 2;
      const hole = floorHoles[0];
      if (!hole) this.floor(x, z, fw, fd, y, floor);
      else {
        const hx0 = hole.x - hole.w / 2;
        const hx1 = hole.x + hole.w / 2;
        const hz0 = hole.z - hole.d / 2;
        const hz1 = hole.z + hole.d / 2;
        const fx0 = x - fw / 2;
        const fx1 = x + fw / 2;
        const fz0 = z - fd / 2;
        const fz1 = z + fd / 2;
        if (hz0 > fz0) this.floor(x, (fz0 + hz0) / 2, fw, hz0 - fz0, y, floor);
        if (hz1 < fz1) this.floor(x, (hz1 + fz1) / 2, fw, fz1 - hz1, y, floor);
        if (hx0 > fx0) this.floor((fx0 + hx0) / 2, (hz0 + hz1) / 2, hx0 - fx0, hz1 - hz0, y, floor);
        if (hx1 < fx1) this.floor((hx1 + fx1) / 2, (hz0 + hz1) / 2, fx1 - hx1, hz1 - hz0, y, floor);
      }
    }
    if (!noCeil) this.box(x, y + h, z, w + thick * 2, 0.3, d + thick * 2, ceil, { castShadow: false });
    if (beams) {
      const n = Math.max(2, Math.round(d / 2.4));
      for (let i = 0; i < n; i++) {
        const bz = z0 + ((i + 0.5) * d) / n;
        this.box(x, y + h - 0.26, bz, w, 0.26, 0.22, 'wood_dark', { collide: false });
      }
    }
    const sides = ['n', 's', 'e', 'w'];
    for (const side of sides) {
      if (omit.includes(side)) continue;
      const alongX = side === 'n' || side === 's';
      const len = alongX ? w : d;
      const mid = alongX ? x : z;
      const c0 = mid - len / 2;
      const c1 = mid + len / 2;
      const ops = [];
      for (const dr of doors) if (dr.side === side) ops.push({ at: (dr.at || 0) + mid, w: dr.w || 1.4, h: dr.h || 2.3, y0: 0, y1: dr.h || 2.3, door: true });
      for (const wn of windows) if (wn.side === side) ops.push({ at: (wn.at || 0) + mid, w: wn.w || 1.4, h: wn.h || 1.6, y0: wn.y ?? 1.0, y1: (wn.y ?? 1.0) + (wn.h || 1.6), door: false, glass: wn.glass !== false });
      ops.sort((a, b) => a.at - b.at);
      const plane = side === 'n' ? z0 - thick / 2 : side === 's' ? z1 + thick / 2 : side === 'e' ? x1 + thick / 2 : x0 - thick / 2;
      const inner = side === 'n' ? z0 : side === 's' ? z1 : side === 'e' ? x1 : x0;
      const dirn = side === 'n' || side === 'w' ? -1 : 1;
      const emit = (a, b, yy0, yy1, mat, collide, extra) => {
        if (b - a < 0.01 || yy1 - yy0 < 0.01) return;
        const c = (a + b) / 2;
        const o = { collide, ...(extra || {}) };
        if (alongX) this.box(c, y + yy0, plane, b - a, yy1 - yy0, thick, mat, o);
        else this.box(plane, y + yy0, c, thick, yy1 - yy0, b - a, mat, o);
      };
      const ext = alongX ? thick : 0;
      let cur = c0 - ext;
      const seg = (to) => {
        if (to - cur < 0.01) return;
        if (wainscot) {
          emit(cur, to, 0, Math.min(1.1, h), wainscot, true);
          emit(cur, to, Math.min(1.1, h), h, wall, false);
        } else emit(cur, to, 0, h, wall, true);
        if (baseboard) {
          const off = inner + dirn * -0.015;
          if (alongX) this.box((cur + to) / 2, y, off, to - cur, 0.16, 0.03, 'wood_dark', { collide: false, castShadow: false });
          else this.box(off, y, (cur + to) / 2, 0.03, 0.16, to - cur, 'wood_dark', { collide: false, castShadow: false });
        }
        if (cornice) {
          const off = inner + dirn * -0.04;
          if (alongX) this.box((cur + to) / 2, y + h - 0.2, off, to - cur, 0.2, 0.08, 'stone_smooth', { collide: false, castShadow: false });
          else this.box(off, y + h - 0.2, (cur + to) / 2, 0.08, 0.2, to - cur, 'stone_smooth', { collide: false, castShadow: false });
        }
      };
      for (const op of ops) {
        const a = op.at - op.w / 2;
        const b = op.at + op.w / 2;
        seg(a);
        if (op.door) {
          emit(a, b, op.y1, h, wall, true);
          const door = { x: alongX ? op.at : plane, y, z: alongX ? plane : op.at, w: op.w, h: op.y1, axis: alongX ? 'x' : 'z' };
          out.doors[side].push(door);
        } else {
          emit(a, b, 0, op.y0, wall, true);
          emit(a, b, op.y1, h, wall, true);
          if (op.glass) {
            const gm = this._mat('glass');
            if (alongX) this.box(op.at, y + op.y0, plane, op.w, op.h, 0.04, 'glass', { collide: false });
            else this.box(plane, y + op.y0, op.at, 0.04, op.h, op.w, 'glass', { collide: false });
            void gm;
            const fx = alongX ? op.at : inner + dirn * -0.03;
            const fz = alongX ? inner + dirn * -0.03 : op.at;
            const fr = 0.07;
            if (alongX) {
              this.box(fx, y + op.y0, fz, op.w + fr * 2, fr, 0.08, 'wood_dark', { collide: false, castShadow: false });
              this.box(fx, y + op.y1 - fr, fz, op.w + fr * 2, fr, 0.08, 'wood_dark', { collide: false, castShadow: false });
              this.box(fx - op.w / 2 - fr / 2, y + op.y0, fz, fr, op.h, 0.08, 'wood_dark', { collide: false, castShadow: false });
              this.box(fx + op.w / 2 + fr / 2, y + op.y0, fz, fr, op.h, 0.08, 'wood_dark', { collide: false, castShadow: false });
              this.box(fx, y + op.y0, fz, fr * 0.6, op.h, 0.05, 'wood_dark', { collide: false, castShadow: false });
              this.box(fx, y + op.y0 + op.h / 2, fz, op.w, fr * 0.6, 0.05, 'wood_dark', { collide: false, castShadow: false });
            } else {
              this.box(fx, y + op.y0, fz, 0.08, fr, op.w + fr * 2, 'wood_dark', { collide: false, castShadow: false });
              this.box(fx, y + op.y1 - fr, fz, 0.08, fr, op.w + fr * 2, 'wood_dark', { collide: false, castShadow: false });
              this.box(fx, y + op.y0, fz - op.w / 2 - fr / 2, 0.08, op.h, fr, 'wood_dark', { collide: false, castShadow: false });
              this.box(fx, y + op.y0, fz + op.w / 2 + fr / 2, 0.08, op.h, fr, 'wood_dark', { collide: false, castShadow: false });
              this.box(fx, y + op.y0, fz, 0.05, op.h, fr * 0.6, 'wood_dark', { collide: false, castShadow: false });
              this.box(fx, y + op.y0 + op.h / 2, fz, 0.05, fr * 0.6, op.w, 'wood_dark', { collide: false, castShadow: false });
            }
            if (this.physics) {
              const c = this.physics.addBox({
                min: alongX ? [a, y + op.y0, plane - 0.03] : [plane - 0.03, y + op.y0, a],
                max: alongX ? [b, y + op.y1, plane + 0.03] : [plane + 0.03, y + op.y1, b],
                solid: true,
                bullets: false,
                sight: false,
                surface: 'glass',
              });
              this.colliders.push(c);
            }
          }
          out.windows[side].push({ x: alongX ? op.at : plane, y: y + op.y0, z: alongX ? plane : op.at, w: op.w, h: op.h, axis: alongX ? 'x' : 'z' });
        }
        cur = b;
      }
      seg(c1 + ext);
    }
    return out;
  }

  stairs(spec) {
    const { x, y = 0, z, dir = 'n', w = 1.6, rise = 3, run = 4.5, mat = 'wood_dark', solid = true } = spec;
    const n = Math.max(2, Math.ceil(rise / 0.22));
    const sh = rise / n;
    const sd = run / n;
    const dx = dir === 'e' ? 1 : dir === 'w' ? -1 : 0;
    const dz = dir === 's' ? 1 : dir === 'n' ? -1 : 0;
    for (let i = 0; i < n; i++) {
      const c = sd * (i + 0.5);
      const hh = solid ? sh * (i + 1) : sh;
      const bx = x + dx * c;
      const bz = z + dz * c;
      if (dx) this.box(bx, solid ? y : y + sh * i, bz, sd, hh, w, mat);
      else this.box(bx, solid ? y : y + sh * i, bz, w, hh, sd, mat);
    }
    return { min: [x - (dx ? 0 : w / 2) - (dx < 0 ? run : 0), y, z - (dz ? 0 : w / 2) - (dz < 0 ? run : 0)], max: [x + (dx ? 0 : w / 2) + (dx > 0 ? run : 0), y + rise, z + (dz ? 0 : w / 2) + (dz > 0 ? run : 0)] };
  }

  platform(spec) {
    const { x, y, z, w, d, h = 0.3, mat = 'iron', railing = '', legs = false } = spec;
    this.box(x, y - h, z, w, h, d, mat);
    if (legs) {
      const lh = Math.max(0.1, y - h);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.box(x + sx * (w / 2 - 0.1), 0, z + sz * (d / 2 - 0.1), 0.12, lh, 0.12, 'iron', { collide: false });
    }
    const rail = (rx, rz, rw, rd) => {
      this.box(rx, y + 1.0, rz, rw, 0.06, rd, 'iron', { collide: false });
      this.box(rx, y + 0.5, rz, rw, 0.04, rd, 'iron', { collide: false });
      const len = Math.max(rw, rd);
      const cnt = Math.max(2, Math.round(len / 1.2));
      for (let i = 0; i <= cnt; i++) {
        const t = i / cnt - 0.5;
        this.box(rx + (rw > rd ? t * rw : 0), y, rz + (rd > rw ? t * rd : 0), 0.05, 1.0, 0.05, 'iron', { collide: false });
      }
      this._collide(rx - rw / 2, y, rz - rd / 2, rx + rw / 2, y + 1.05, rz + rd / 2, 'metal', { bullets: false, sight: false });
    };
    if (railing.includes('n')) rail(x, z - d / 2 + 0.03, w, 0.05);
    if (railing.includes('s')) rail(x, z + d / 2 - 0.03, w, 0.05);
    if (railing.includes('e')) rail(x + w / 2 - 0.03, z, 0.05, d);
    if (railing.includes('w')) rail(x - w / 2 + 0.03, z, 0.05, d);
    return { min: [x - w / 2, y - h, z - d / 2], max: [x + w / 2, y, z + d / 2] };
  }

  arch(spec) {
    const { x, y = 0, z, w = 1.4, h = 2.4, axis = 'x', depth = 0.5, frame = 0.2, mat = 'stone_smooth', round = true } = spec;
    const g = geom.arch({ w, h, depth, frame, round, tile: this._mat(mat).userData.tile || 1 });
    M.compose(V.set(x, y, z), Q.setFromEuler(E.set(0, axis === 'x' ? 0 : Math.PI / 2, 0)), S.set(1, 1, 1));
    this.mesh(g, mat, M.clone());
    const hw = w / 2 + frame / 2;
    if (axis === 'x') {
      this._collide(x - hw - frame / 2, y, z - depth / 2, x - hw + frame / 2, y + h, z + depth / 2, 'stone');
      this._collide(x + hw - frame / 2, y, z - depth / 2, x + hw + frame / 2, y + h, z + depth / 2, 'stone');
    } else {
      this._collide(x - depth / 2, y, z - hw - frame / 2, x + depth / 2, y + h, z - hw + frame / 2, 'stone');
      this._collide(x - depth / 2, y, z + hw - frame / 2, x + depth / 2, y + h, z + hw + frame / 2, 'stone');
    }
  }

  pillar(spec) {
    const { x, y = 0, z, h = 4, r = 0.3, mat = 'stone_smooth', square = false, cap = true } = spec;
    const m = this._mat(mat);
    const tile = m.userData.tile || 1;
    const parts = [];
    if (square) parts.push(geom.box(r * 2, h, r * 2, tile));
    else parts.push(geom.cyl(r * 0.92, r, h, 14, tile));
    if (cap) {
      parts.push(geom.xf(geom.bevelBox(r * 2.6, 0.22, r * 2.6, 0.03, tile), { p: [0, h - 0.11, 0] }));
      parts.push(geom.xf(geom.bevelBox(r * 2.6, 0.26, r * 2.6, 0.03, tile), { p: [0, 0.13, 0] }));
    }
    const g = geom.merge(parts);
    M.compose(V.set(x, y + h / 2, z), Q.identity(), S.set(1, 1, 1));
    this.mesh(g, mat, M.clone());
    this._collide(x - r, y, z - r, x + r, y + h, z + r, m.userData.surface);
  }

  placeProp(name, opts = {}) {
    const { x = 0, y = 0, z = 0, rotY = 0, scale = 1 } = opts;
    const params = { ...opts };
    delete params.x;
    delete params.y;
    delete params.z;
    delete params.rotY;
    delete params.scale;
    const group = this.props.create(name, params);
    group.position.set(x, y, z);
    group.rotation.y = rotY;
    if (typeof scale === 'number') group.scale.setScalar(scale);
    else if (scale) group.scale.set(scale[0], scale[1], scale[2]);
    group.updateMatrixWorld(true);
    const staticMeshes = [];
    group.traverse((o) => {
      if (!o.isMesh) return;
      let dyn = false;
      for (let p = o; p; p = p.parent) if (p.userData && p.userData.dynamic) dyn = true;
      if (!dyn) staticMeshes.push(o);
    });
    for (const o of staticMeshes) {
      const g = geom.prep(o.geometry);
      g.applyMatrix4(o.matrixWorld);
      g.computeBoundingBox();
      const bb = g.boundingBox;
      const mat = o.material;
      this._append(g, mat, (bb.min.x + bb.max.x) / 2, (bb.min.z + bb.max.z) / 2, o.castShadow !== false);
      this._grow(bb.min.x, bb.min.y, bb.min.z);
      this._grow(bb.max.x, bb.max.y, bb.max.z);
      g.dispose();
      o.parent.remove(o);
    }
    const colliders = [];
    const ud = group.userData;
    for (const c of ud.colliders || []) {
      let x0 = Infinity;
      let y0 = Infinity;
      let z0 = Infinity;
      let x1 = -Infinity;
      let y1 = -Infinity;
      let z1 = -Infinity;
      for (let i = 0; i < 8; i++) {
        V.set(i & 1 ? c.max[0] : c.min[0], i & 2 ? c.max[1] : c.min[1], i & 4 ? c.max[2] : c.min[2]).applyMatrix4(group.matrixWorld);
        x0 = Math.min(x0, V.x);
        y0 = Math.min(y0, V.y);
        z0 = Math.min(z0, V.z);
        x1 = Math.max(x1, V.x);
        y1 = Math.max(y1, V.y);
        z1 = Math.max(z1, V.z);
      }
      const col = this.physics.addBox({ min: [x0, y0, z0], max: [x1, y1, z1], surface: c.surface || 'metal' });
      this.colliders.push(col);
      colliders.push(col);
    }
    const lights = [];
    for (const l of ud.lights || []) {
      V.set(l.pos[0], l.pos[1], l.pos[2]).applyMatrix4(group.matrixWorld);
      const h = this.lights.add({ x: V.x, y: V.y, z: V.z, color: l.color ?? 0xffc878, intensity: (l.intensity ?? 30) * LIGHT_K, distance: l.distance ?? 10, flicker: l.flicker ?? 0, enabled: true });
      this.lightHandles.push(h);
      lights.push(h);
    }
    const emitters = [];
    for (const e of ud.emitters || []) {
      V.set(e.pos[0], e.pos[1], e.pos[2]).applyMatrix4(group.matrixWorld);
      const dir = new THREE.Vector3(e.dir ? e.dir[0] : 0, e.dir ? e.dir[1] : 1, e.dir ? e.dir[2] : 0).transformDirection(group.matrixWorld);
      const em = { type: e.type || 'steam', x: V.x, y: V.y, z: V.z, dir, rate: e.rate ?? 1, spread: e.spread ?? 0.3, acc: Math.random(), pos: [V.x, V.y, V.z], group };
      this.emitters.push(em);
      emitters.push(em);
    }
    if (ud.animate) this.animators.push((t, dt) => ud.animate(t, dt, group));
    for (const s of ud.sounds || []) {
      V.set(s.pos ? s.pos[0] : 0, s.pos ? s.pos[1] : 0, s.pos ? s.pos[2] : 0).applyMatrix4(group.matrixWorld);
      if (G_audio()) G_audio().loop(s.name, { pos: V.clone(), volume: s.volume ?? 0.5 });
    }
    if (group.children.length) this.root.add(group);
    return { group, colliders, lights, emitters };
  }

  addLight(desc) {
    const h = this.lights.add({ ...desc, intensity: (desc.intensity ?? 30) * LIGHT_K });
    this.lightHandles.push(h);
    return h;
  }

  addEmitter(desc) {
    const em = { type: desc.type || 'steam', x: desc.x, y: desc.y, z: desc.z, dir: new THREE.Vector3(...(desc.dir || [0, 1, 0])), rate: desc.rate ?? 1, spread: desc.spread ?? 0.3, acc: Math.random(), pos: [desc.x, desc.y, desc.z] };
    this.emitters.push(em);
    return em;
  }

  addAnimator(fn) {
    this.animators.push(fn);
  }

  finalize() {
    let meshes = 0;
    for (const b of this.buffers.values()) {
      if (!b.pos.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b.pos), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(b.nor), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(b.uv), 2));
      g.computeBoundingSphere();
      g.computeBoundingBox();
      const mesh = new THREE.Mesh(g, b.mat);
      mesh.castShadow = b.shadow;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      this.root.add(mesh);
      meshes++;
    }
    this.buffers.clear();
    const stats = { meshes, tris: this.tris, colliders: this.colliders.length, boxes: this.boxes };
    this.tris = 0;
    this.boxes = 0;
    return stats;
  }

  dispose() {
    this.root.traverse((o) => {
      if (o.isMesh && o.userData.own !== false && o.geometry && o.parent === this.root && o.geometry.attributes.position && !o.userData.dynamic) o.geometry.dispose();
    });
    for (const c of this.colliders) this.physics.removeBox(c);
    for (const h of this.lightHandles) h.remove();
    this.colliders.length = 0;
    this.lightHandles.length = 0;
    this.animators.length = 0;
    this.emitters.length = 0;
    this.buffers.clear();
    this.root.clear();
    this.bounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
    this.tris = 0;
    this.boxes = 0;
  }
}

function G_audio() {
  return globalThis.G ? globalThis.G.audio : null;
}
