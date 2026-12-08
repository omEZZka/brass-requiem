import * as THREE from 'three';

const DOWN = new THREE.Vector3(0, -1, 0);
const _o = new THREE.Vector3();

export class NavGrid {
  constructor(physics, bounds, cell = 0.75) {
    this.physics = physics;
    this.cell = cell;
    this.x0 = bounds.min[0];
    this.z0 = bounds.min[2];
    this.y0 = bounds.min[1];
    this.y1 = bounds.max[1];
    this.nx = Math.max(1, Math.ceil((bounds.max[0] - bounds.min[0]) / cell));
    this.nz = Math.max(1, Math.ceil((bounds.max[2] - bounds.min[2]) / cell));
    const n = this.nx * this.nz * 3;
    this.h = new Float32Array(n).fill(NaN);
    this.g = new Float32Array(n);
    this.f = new Float32Array(n);
    this.par = new Int32Array(n);
    this.stamp = new Int32Array(n);
    this.closed = new Int32Array(n);
    this.cur = 0;
    this.heap = [];
  }

  build() {
    const ph = this.physics;
    const r = 0.3;
    for (let iz = 0; iz < this.nz; iz++) {
      for (let ix = 0; ix < this.nx; ix++) {
        const x = this.x0 + (ix + 0.5) * this.cell;
        const z = this.z0 + (iz + 0.5) * this.cell;
        let top = this.y1;
        let layer = 0;
        const i = (iz * this.nx + ix) * 3;
        while (layer < 3 && top > this.y0) {
          _o.set(x, top, z);
          const hit = ph.raycast(_o, DOWN, top - this.y0, 'solid');
          if (!hit) break;
          const y = hit.point.y;
          if (!ph.overlap([x - r, y + 0.12, z - r], [x + r, y + 1.7, z + r], 'solid')) this.h[i + layer++] = y;
          top = y - 0.4;
        }
      }
    }
  }

  _node(x, z, yHint) {
    const ix = Math.floor((x - this.x0) / this.cell);
    const iz = Math.floor((z - this.z0) / this.cell);
    if (ix < 0 || iz < 0 || ix >= this.nx || iz >= this.nz) return -1;
    const i = (iz * this.nx + ix) * 3;
    let best = -1;
    let bd = 2.5;
    for (let l = 0; l < 3; l++) {
      const y = this.h[i + l];
      if (y !== y) continue;
      const d = Math.abs(y - yHint);
      if (d < bd) {
        bd = d;
        best = i + l;
      }
    }
    return best;
  }

  _center(node, out) {
    const i = (node / 3) | 0;
    out.set(this.x0 + ((i % this.nx) + 0.5) * this.cell, this.h[node], this.z0 + (((i / this.nx) | 0) + 0.5) * this.cell);
    return out;
  }

  walkable(x, z, yHint) {
    return this._node(x, z, yHint) >= 0;
  }

  heightAt(x, z, yHint) {
    const n = this._node(x, z, yHint);
    return n >= 0 ? this.h[n] : null;
  }

  nearestWalkable(p, maxR = 3) {
    const n = this._node(p.x, p.z, p.y);
    if (n >= 0) return this._center(n, new THREE.Vector3());
    for (let r = this.cell; r <= maxR; r += this.cell) {
      for (let a = 0; a < 8; a++) {
        const m = this._node(p.x + Math.cos(a * 0.785) * r, p.z + Math.sin(a * 0.785) * r, p.y);
        if (m >= 0) return this._center(m, new THREE.Vector3());
      }
    }
    return null;
  }

  findPath(from, to) {
    const s = this._node(from.x, from.z, from.y);
    const t = this._node(to.x, to.z, to.y);
    if (s < 0 || t < 0) return null;
    if (s === t) return [{ x: to.x, y: this.h[t], z: to.z }];
    const { g, f, par, stamp, closed, h, nx, nz, heap } = this;
    const cur = ++this.cur;
    const ti = (t / 3) | 0;
    const tix = ti % nx;
    const tiz = (ti / nx) | 0;
    heap.length = 0;
    const push = (n) => {
      heap.push(n);
      let i = heap.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (f[heap[p]] <= f[heap[i]]) break;
        const tmp = heap[p];
        heap[p] = heap[i];
        heap[i] = tmp;
        i = p;
      }
    };
    const pop = () => {
      const top = heap[0];
      const last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        let i = 0;
        for (;;) {
          const l = i * 2 + 1;
          const r = l + 1;
          let m = i;
          if (l < heap.length && f[heap[l]] < f[heap[m]]) m = l;
          if (r < heap.length && f[heap[r]] < f[heap[m]]) m = r;
          if (m === i) break;
          const tmp = heap[m];
          heap[m] = heap[i];
          heap[i] = tmp;
          i = m;
        }
      }
      return top;
    };
    g[s] = 0;
    f[s] = 0;
    par[s] = -1;
    stamp[s] = cur;
    push(s);
    let iter = 0;
    let found = false;
    while (heap.length && iter++ < 6000) {
      const n = pop();
      if (closed[n] === cur) continue;
      closed[n] = cur;
      if (n === t) {
        found = true;
        break;
      }
      const i = (n / 3) | 0;
      const ix = i % nx;
      const iz = (i / nx) | 0;
      const y = h[n];
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dz) continue;
          const jx = ix + dx;
          const jz = iz + dz;
          if (jx < 0 || jz < 0 || jx >= nx || jz >= nz) continue;
          const j = (jz * nx + jx) * 3;
          for (let l = 0; l < 3; l++) {
            const m = j + l;
            const ym = h[m];
            if (ym !== ym || Math.abs(ym - y) > 0.5 || closed[m] === cur) continue;
            const cost = g[n] + (dx && dz ? 1.414 : 1);
            if (stamp[m] !== cur || cost < g[m]) {
              g[m] = cost;
              stamp[m] = cur;
              par[m] = n;
              f[m] = cost + Math.hypot(jx - tix, jz - tiz);
              push(m);
            }
          }
        }
      }
    }
    if (!found) return null;
    const path = [];
    let n = t;
    while (n !== -1 && n !== s) {
      path.push(this._center(n, new THREE.Vector3()));
      n = par[n];
    }
    path.reverse();
    if (path.length) {
      path[path.length - 1].x = to.x;
      path[path.length - 1].z = to.z;
    }
    return path;
  }
}
