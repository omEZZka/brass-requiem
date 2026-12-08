import * as THREE from 'three';

const CELL = 4;
const EPS = 0.001;

export class Physics {
  constructor() {
    this.colliders = [];
    this.grid = new Map();
    this.nextId = 1;
    this.stamp = 1;
  }

  addBox({ min, max, solid = true, bullets = true, sight = true, surface = 'stone', tag = null }) {
    const c = {
      id: this.nextId++,
      min: [Math.min(min[0], max[0]), Math.min(min[1], max[1]), Math.min(min[2], max[2])],
      max: [Math.max(min[0], max[0]), Math.max(min[1], max[1]), Math.max(min[2], max[2])],
      solid,
      bullets,
      sight,
      surface,
      tag,
      enabled: true,
      cells: [],
    };
    this.colliders.push(c);
    this._insert(c);
    return c;
  }

  _insert(c) {
    const x0 = Math.floor(c.min[0] / CELL);
    const x1 = Math.floor(c.max[0] / CELL);
    const z0 = Math.floor(c.min[2] / CELL);
    const z1 = Math.floor(c.max[2] / CELL);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const k = cx * 100003 + cz;
        let arr = this.grid.get(k);
        if (!arr) {
          arr = [];
          this.grid.set(k, arr);
        }
        arr.push(c);
        c.cells.push(k);
      }
    }
  }

  removeBox(c) {
    if (!c) return;
    for (const k of c.cells) {
      const arr = this.grid.get(k);
      if (!arr) continue;
      const i = arr.indexOf(c);
      if (i >= 0) arr.splice(i, 1);
    }
    c.cells = [];
    const i = this.colliders.indexOf(c);
    if (i >= 0) this.colliders.splice(i, 1);
  }

  clear() {
    this.colliders.length = 0;
    this.grid.clear();
  }

  get count() {
    return this.colliders.length;
  }

  _forCells(min, max, fn) {
    this.stamp++;
    const st = this.stamp;
    const x0 = Math.floor(min[0] / CELL);
    const x1 = Math.floor(max[0] / CELL);
    const z0 = Math.floor(min[2] / CELL);
    const z1 = Math.floor(max[2] / CELL);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const arr = this.grid.get(cx * 100003 + cz);
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) {
          const c = arr[i];
          if (c._st === st) continue;
          c._st = st;
          if (fn(c)) return c;
        }
      }
    }
    return null;
  }

  _hits(c, min, max) {
    return c.enabled && min[0] < c.max[0] && max[0] > c.min[0] && min[1] < c.max[1] && max[1] > c.min[1] && min[2] < c.max[2] && max[2] > c.min[2];
  }

  query(min, max, out = []) {
    out.length = 0;
    this._forCells(min, max, (c) => {
      if (this._hits(c, min, max)) out.push(c);
      return false;
    });
    return out;
  }

  overlap(min, max, mask = 'solid') {
    return !!this._forCells(min, max, (c) => c[mask] && this._hits(c, min, max));
  }

  raycast(origin, dir, maxDist, mask = 'bullets') {
    const o = [origin.x, origin.y, origin.z];
    const d = [dir.x, dir.y, dir.z];
    let best = null;
    let bestT = maxDist;
    const push = (c) => {
      if (!c.enabled || !c[mask]) return false;
      const t = rayBox(o, d, c.min, c.max, bestT);
      if (t !== null && t.t < bestT) {
        bestT = t.t;
        best = { c, axis: t.axis, sign: t.sign };
        return false;
      }
      return false;
    };
    if (Math.abs(d[0]) < 1e-9 && Math.abs(d[1]) < 1e-9 && Math.abs(d[2]) < 1e-9) return null;
    let cx = Math.floor(o[0] / CELL);
    let cz = Math.floor(o[2] / CELL);
    const stepX = d[0] > 0 ? 1 : -1;
    const stepZ = d[2] > 0 ? 1 : -1;
    const tdx = Math.abs(d[0]) > 1e-9 ? Math.abs(CELL / d[0]) : Infinity;
    const tdz = Math.abs(d[2]) > 1e-9 ? Math.abs(CELL / d[2]) : Infinity;
    let tmx = Math.abs(d[0]) > 1e-9 ? ((stepX > 0 ? (cx + 1) * CELL - o[0] : o[0] - cx * CELL) / Math.abs(d[0])) : Infinity;
    let tmz = Math.abs(d[2]) > 1e-9 ? ((stepZ > 0 ? (cz + 1) * CELL - o[2] : o[2] - cz * CELL) / Math.abs(d[2])) : Infinity;
    const whole = [-1e9, -1e9, -1e9, 1e9, 1e9, 1e9];
    const min4 = [0, 0, 0];
    const max4 = [0, 0, 0];
    for (let i = 0; i < 400; i++) {
      const arr = this.grid.get(cx * 100003 + cz);
      if (arr) {
        this.stamp++;
        const st = this.stamp;
        for (let j = 0; j < arr.length; j++) {
          const c = arr[j];
          if (c._st === st) continue;
          c._st = st;
          push(c);
        }
      }
      const next = Math.min(tmx, tmz);
      if (next > bestT) break;
      if (tmx < tmz) {
        tmx += tdx;
        cx += stepX;
      } else {
        tmz += tdz;
        cz += stepZ;
      }
      void whole;
      void min4;
      void max4;
    }
    if (!best) return null;
    const t = bestT;
    const point = new THREE.Vector3(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t);
    const normal = new THREE.Vector3();
    normal.setComponent(best.axis, best.sign);
    return { dist: t, point, normal, collider: best.c };
  }

  lineOfSight(a, b) {
    _los.subVectors(b, a);
    const len = _los.length();
    if (len < 1e-6) return true;
    _los.multiplyScalar(1 / len);
    const hit = this.raycast(a, _los, len, 'sight');
    return !hit || hit.dist >= len - 0.05;
  }

  surfaceBelow(pos) {
    _down.set(pos.x, pos.y + 0.08, pos.z);
    const hit = this.raycast(_down, DOWN, 0.3, 'solid');
    return hit ? hit.collider.surface : 'stone';
  }

  moveCharacter(body, dt) {
    const r = body.radius;
    const h = body.height;
    const step = body.stepHeight ?? 0.45;
    body.hitWall = false;
    body.hitCeil = false;
    this._moveAxis(body, 0, body.vel.x * dt, r, h, step);
    this._moveAxis(body, 2, body.vel.z * dt, r, h, step);
    const dy = body.vel.y * dt;
    const wasGround = body.onGround;
    body.onGround = false;
    body.pos.y += dy === 0 ? -EPS : dy;
    const min = [body.pos.x - r, body.pos.y, body.pos.z - r];
    const max = [body.pos.x + r, body.pos.y + h, body.pos.z + r];
    const list = this.query(min, max, _tmp);
    if (list.length) {
      if (dy <= 0) {
        let top = -Infinity;
        for (const c of list) if (c.solid && c.max[1] <= body.pos.y - dy + 0.02 && c.max[1] > top) top = c.max[1];
        if (top > -Infinity) {
          body.pos.y = top;
          body.vel.y = 0;
          body.onGround = true;
        }
      } else {
        let bot = Infinity;
        for (const c of list) if (c.solid && c.min[1] < bot) bot = c.min[1];
        if (bot < Infinity) {
          body.pos.y = bot - h - EPS;
          body.vel.y = 0;
          body.hitCeil = true;
        }
      }
    }
    if (!body.onGround && dy <= 0 && Math.abs(dy) < 0.02) {
      const min2 = [body.pos.x - r, body.pos.y - 0.04, body.pos.z - r];
      const max2 = [body.pos.x + r, body.pos.y + 0.01, body.pos.z + r];
      if (this.overlap(min2, max2, 'solid')) {
        body.onGround = true;
        body.vel.y = 0;
      }
    }
    body.wasGround = wasGround;
  }

  _moveAxis(body, axis, delta, r, h, step) {
    if (delta === 0) return;
    const p = body.pos;
    const before = axis === 0 ? p.x : p.z;
    if (axis === 0) p.x += delta;
    else p.z += delta;
    for (let iter = 0; iter < 4; iter++) {
      const min = [p.x - r, p.y, p.z - r];
      const max = [p.x + r, p.y + h, p.z + r];
      const list = this.query(min, max, _tmp);
      let blocked = null;
      for (const c of list) {
        if (!c.solid) continue;
        const rise = c.max[1] - p.y;
        const canStep = rise > 0.001 && rise <= step && (body.onGround || body.wasGround);
        if (canStep) {
          const min2 = [min[0], c.max[1] + 0.002, min[2]];
          const max2 = [max[0], c.max[1] + 0.002 + h, max[2]];
          if (!this.overlap(min2, max2, 'solid')) {
            p.y = c.max[1] + 0.002;
            continue;
          }
        }
        if (c.max[1] <= p.y + 0.001 || c.min[1] >= p.y + h - 0.001) continue;
        blocked = c;
        break;
      }
      if (!blocked) break;
      if (delta > 0) {
        if (axis === 0) p.x = blocked.min[0] - r - EPS;
        else p.z = blocked.min[2] - r - EPS;
      } else if (axis === 0) p.x = blocked.max[0] + r + EPS;
      else p.z = blocked.max[2] + r + EPS;
      if (axis === 0) body.vel.x = 0;
      else body.vel.z = 0;
      body.hitWall = true;
    }
    const after = axis === 0 ? p.x : p.z;
    body.moved = Math.abs(after - before);
  }
}

const _tmp = [];
const _los = new THREE.Vector3();
const _down = new THREE.Vector3();
const DOWN = new THREE.Vector3(0, -1, 0);

function rayBox(o, d, min, max, tMax) {
  let tmin = 0;
  let tmax = tMax;
  let axis = -1;
  let sign = 0;
  for (let i = 0; i < 3; i++) {
    const inv = d[i] !== 0 ? 1 / d[i] : Infinity;
    let t1 = (min[i] - o[i]) * inv;
    let t2 = (max[i] - o[i]) * inv;
    let s = -1;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
      s = 1;
    }
    if (t1 > tmin) {
      tmin = t1;
      axis = i;
      sign = s;
    }
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return null;
  }
  if (axis < 0 || tmin <= 0) return null;
  return { t: tmin, axis, sign };
}
