
import * as THREE from 'three';
import { G } from '../core/globals.js';
import { TAU, clamp01, fbm2 } from '../core/mathutil.js';
import { box, cone, cyl, quad } from './geom.js';

const LINE_VS = `
precision highp float;

attribute vec4 aTint;

varying vec4 vTint;
varying float vEdge;

void main() {
  vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  vec3 n = normalize(normalMatrix * mat3(instanceMatrix) * normal);
  vEdge = abs(dot(n, normalize(-mv.xyz)));
  vTint = aTint;
  gl_Position = projectionMatrix * mv;
}
`;

const LINE_FS = `
precision highp float;

varying vec4 vTint;
varying float vEdge;

void main() {
  float a = vTint.a * (0.2 + 0.8 * vEdge * vEdge);
  gl_FragColor = vec4(vTint.rgb, a);
  #include <colorspace_fragment>
}
`;

const DECAL_VS = `
precision highp float;

attribute vec4 aTint;
attribute float aCell;

varying vec4 vTint;
varying vec2 vUv;

void main() {
  vTint = aTint;
  vUv = (uv + vec2(mod(aCell, 2.0), floor(aCell * 0.5))) * 0.5;
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
}
`;

const DECAL_FS = `
precision highp float;

uniform sampler2D uMap;

varying vec4 vTint;
varying vec2 vUv;

void main() {
  vec4 t = texture2D(uMap, vUv);
  gl_FragColor = vec4(clamp(t.rgb * vTint.rgb, 0.0, 1.0), t.a * vTint.a);
  #include <colorspace_fragment>
}
`;

const SURFACES = {
  metal: { spark: 10, dust: 2, chips: 0, cell: 0, tint: [1, 1, 1], size: 0.085, dustColor: 0x6a625a, chipColor: 0x55504a, alpha: 0.9, splash: false },
  stone: { spark: 3, dust: 5, chips: 4, cell: 1, tint: [1, 1, 1], size: 0.11, dustColor: 0x9a9288, chipColor: 0x7d766c, alpha: 0.85, splash: false },
  wood: { spark: 0, dust: 4, chips: 6, cell: 2, tint: [1, 0.85, 0.65], size: 0.095, dustColor: 0x8a6a48, chipColor: 0x6b4a2c, alpha: 0.85, splash: false },
  glass: { spark: 0, dust: 0, chips: 8, cell: 3, tint: [0.9, 1, 1], size: 0.17, dustColor: 0xdfeef5, chipColor: 0xe8f6ff, alpha: 0.75, splash: false },
  cloth: { spark: 0, dust: 3, chips: 0, cell: 1, tint: [0.55, 0.5, 0.45], size: 0.06, dustColor: 0x7a7068, chipColor: 0x6a625a, alpha: 0.8, splash: false },
  dirt: { spark: 0, dust: 7, chips: 3, cell: 1, tint: [0.7, 0.55, 0.4], size: 0.09, dustColor: 0x6e5a44, chipColor: 0x4e3f2e, alpha: 0.8, splash: false },
  water: { spark: 0, dust: 0, chips: 0, cell: -1, tint: [1, 1, 1], size: 0, dustColor: 0xdcefff, chipColor: 0xdcefff, alpha: 0, splash: true },
  flesh: { spark: 0, dust: 4, chips: 0, cell: 1, tint: [0.75, 0.12, 0.1], size: 0.08, dustColor: 0x5a1410, chipColor: 0x4a100c, alpha: 0.85, splash: false },
};

const fin = (v, d) => (typeof v === 'number' && v === v && v !== Infinity && v !== -Infinity ? v : d);
const vx = (v, d) => (v == null ? d : typeof v === 'number' ? (v === v ? v : d) : v.x !== undefined ? v.x : v[0] !== undefined ? v[0] : d);
const hexOf = (v, d) => (typeof v === 'number' && v === v ? v : v && v.isColor ? v.getHex() : d);

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _s1 = new THREE.Vector3();
const _q1 = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();
const _m1 = new THREE.Matrix4();
const _up = new THREE.Vector3(0, 1, 0);
const _fw = new THREE.Vector3(0, 0, 1);
const _c1 = new THREE.Color();
const _p = [0, 0, 0];
const _n = [0, 1, 0];

function makeDesc(kind) {
  return {
    pos: _p,
    count: 0,
    life: [0, 0],
    size: [0, 0],
    speed: [0, 0],
    dir: _n,
    spread: 0,
    gravity: 0,
    drag: 0,
    color: [0, 0],
    alpha: [0, 0],
    kind,
    radius: 0,
  };
}

function fill(d, count, l0, l1, s0, s1, v0, v1, spread, gravity, drag, c0, c1, a0, a1, radius) {
  d.count = count;
  d.life[0] = l0;
  d.life[1] = l1;
  d.size[0] = s0;
  d.size[1] = s1;
  d.speed[0] = v0;
  d.speed[1] = v1;
  d.spread = spread;
  d.gravity = gravity;
  d.drag = drag;
  d.color[0] = c0;
  d.color[1] = c1;
  d.alpha[0] = a0;
  d.alpha[1] = a1;
  d.radius = radius;
  return d;
}

const _dDust = makeDesc('dust');
const _dChips = makeDesc('debris');
const _dFire = makeDesc('soft');
const _dSmoke = makeDesc('smoke');
const _dSpark = makeDesc('spark');
const _dEmber = makeDesc('ember');
const _dMist = makeDesc('steam');
const _dDrop = makeDesc('dust');

function makeDataTexture(data, size, srgb) {
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeFlashTexture() {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = ((x + 0.5) / size) * 2 - 1;
      const v = ((y + 0.5) / size) * 2 - 1;
      const r = Math.hypot(u, v);
      const ang = Math.atan2(v, u);
      const core = Math.pow(Math.max(0, 1 - r * 1.7), 2);
      const spike = Math.pow(Math.abs(Math.cos(ang * 2.5)), 6) * Math.pow(Math.max(0, 1 - r), 1.6);
      const edge = clamp01((1 - Math.max(Math.abs(u), Math.abs(v))) * 10);
      const a = clamp01(core * 1.4 + spike * 0.9) * edge;
      const o = (y * size + x) * 4;
      data[o] = 255;
      data[o + 1] = 255;
      data[o + 2] = 255;
      data[o + 3] = Math.round(a * 255);
    }
  }
  return makeDataTexture(data, size, true);
}

function makeRingTexture() {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = ((x + 0.5) / size) * 2 - 1;
      const v = ((y + 0.5) / size) * 2 - 1;
      const r = Math.hypot(u, v);
      const band = Math.exp(-Math.pow((r - 0.8) / 0.09, 2));
      const inner = Math.max(0, 1 - r) * 0.14;
      const edge = clamp01((1 - Math.max(Math.abs(u), Math.abs(v))) * 10);
      const a = clamp01(band + inner) * edge;
      const o = (y * size + x) * 4;
      data[o] = 255;
      data[o + 1] = 255;
      data[o + 2] = 255;
      data[o + 3] = Math.round(a * 255);
    }
  }
  return makeDataTexture(data, size, true);
}

function makeDecalAtlas() {
  const cell = 64;
  const size = cell * 2;
  const data = new Uint8Array(size * size * 4);
  for (let cy = 0; cy < 2; cy++) {
    for (let cx = 0; cx < 2; cx++) {
      const idx = cy * 2 + cx;
      for (let y = 0; y < cell; y++) {
        for (let x = 0; x < cell; x++) {
          const u = ((x + 0.5) / cell) * 2 - 1;
          const v = ((y + 0.5) / cell) * 2 - 1;
          const r = Math.hypot(u, v);
          const ang = Math.atan2(v, u);
          const n1 = fbm2(u * 4.1 + 3.3, v * 4.1 + 8.7, 3, 41);
          const n2 = fbm2(u * 9.5 + 1.1, v * 9.5 + 4.9, 2, 57);
          let cr = 0.05;
          let cg = 0.05;
          let cb = 0.05;
          let a = 0;
          if (idx === 0) {
            const hole = clamp01((0.3 - r) * 9);
            const rim = Math.exp(-Math.pow((r - 0.34) / 0.07, 2));
            const scorch = clamp01((0.95 - r) * 1.5) * (0.35 + 0.5 * n1);
            a = Math.max(hole * 0.95, rim * 0.75, scorch * 0.6);
            const bright = rim * 0.75;
            cr = 0.04 + bright * 0.62;
            cg = 0.04 + bright * 0.6;
            cb = 0.045 + bright * 0.58;
          } else if (idx === 1) {
            const hole = clamp01((0.28 - r) * 8);
            const dustRing = Math.exp(-Math.pow((r - 0.5) / 0.22, 2)) * (0.4 + 0.7 * n1);
            const fade = clamp01((1 - r) * 2.2);
            a = clamp01(Math.max(hole * 0.92, dustRing * 0.7 * fade));
            const light = clamp01(dustRing * 1.3) * (1 - hole);
            cr = 0.06 + light * 0.5 * (0.7 + 0.5 * n2);
            cg = 0.06 + light * 0.48 * (0.7 + 0.5 * n2);
            cb = 0.06 + light * 0.45 * (0.7 + 0.5 * n2);
          } else if (idx === 2) {
            const su = u * 1.0;
            const sv = v * 2.8;
            const rr = Math.hypot(su, sv);
            const hole = clamp01((0.3 - rr) * 8);
            const streak = clamp01((1 - rr) * 1.4) * (0.3 + 0.9 * fbm2(u * 3.2 + 5.5, v * 14 + 2.2, 2, 73));
            a = clamp01(Math.max(hole * 0.9, streak * 0.55));
            const light = clamp01(streak) * (1 - hole) * 0.42;
            cr = 0.07 + light * 0.55;
            cg = 0.05 + light * 0.4;
            cb = 0.035 + light * 0.25;
          } else {
            const rays = Math.pow(Math.abs(Math.cos(ang * 3.5 + n1 * 2.2)), 42) * clamp01((1 - r) * 1.6);
            const ringC = Math.exp(-Math.pow((r - 0.45 - n2 * 0.1) / 0.035, 2)) * 0.6;
            const hole = clamp01((0.14 - r) * 12);
            a = clamp01(Math.max(rays * 0.85, ringC * 0.7, hole * 0.8));
            const w = 0.75 + 0.25 * n2;
            cr = 0.85 * w;
            cg = 0.92 * w;
            cb = 0.95 * w;
            if (hole > 0.5) {
              cr = 0.08;
              cg = 0.08;
              cb = 0.09;
            }
          }
          const edge = clamp01((1 - Math.max(Math.abs(u), Math.abs(v))) * 12);
          const o = ((cy * cell + y) * size + cx * cell + x) * 4;
          data[o] = Math.round(clamp01(cr) * 255);
          data[o + 1] = Math.round(clamp01(cg) * 255);
          data[o + 2] = Math.round(clamp01(cb) * 255);
          data[o + 3] = Math.round(clamp01(a) * edge * 255);
        }
      }
    }
  }
  return makeDataTexture(data, size, true);
}

class LinePool {
  constructor(cap) {
    this.cap = cap;
    this.n = 0;
    this.geo = cyl(1, 1, 1, 6, 1, true);
    this.tint = new Float32Array(cap * 4);
    this.tintAttr = new THREE.InstancedBufferAttribute(this.tint, 4);
    this.tintAttr.setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('aTint', this.tintAttr);
    this.mat = new THREE.ShaderMaterial({
      vertexShader: LINE_VS,
      fragmentShader: LINE_FS,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.InstancedMesh(this.geo, this.mat, cap);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.visible = false;
    this.mesh.renderOrder = 13;
    this.mesh.name = 'fx_lines';
    const f = () => new Float32Array(cap);
    this.ax = f();
    this.ay = f();
    this.az = f();
    this.bx = f();
    this.by = f();
    this.bz = f();
    this.w = f();
    this.life = f();
    this.dur = f();
    this.mode = f();
    this.gain = f();
    this.r = f();
    this.g = f();
    this.b = f();
  }

  add(ax, ay, az, bx, by, bz, hex, width, dur, mode, gain) {
    let i;
    if (this.n < this.cap) {
      i = this.n++;
    } else {
      i = 0;
      let best = this.life[0] / this.dur[0];
      for (let j = 1; j < this.cap; j++) {
        const k = this.life[j] / this.dur[j];
        if (k < best) {
          best = k;
          i = j;
        }
      }
    }
    this.ax[i] = ax;
    this.ay[i] = ay;
    this.az[i] = az;
    this.bx[i] = bx;
    this.by[i] = by;
    this.bz[i] = bz;
    this.w[i] = width > 0 ? width : 0.02;
    this.life[i] = dur;
    this.dur[i] = dur;
    this.mode[i] = mode;
    this.gain[i] = gain;
    _c1.setHex(hexOf(hex, 0xffd9a0));
    this.r[i] = _c1.r;
    this.g[i] = _c1.g;
    this.b[i] = _c1.b;
    const o = i * 4;
    this.tint[o] = _c1.r * gain;
    this.tint[o + 1] = _c1.g * gain;
    this.tint[o + 2] = _c1.b * gain;
    this.tint[o + 3] = gain;
    this._matrix(i, this.w[i]);
  }

  _matrix(i, w) {
    const ax = this.ax[i];
    const ay = this.ay[i];
    const az = this.az[i];
    let dx = this.bx[i] - ax;
    let dy = this.by[i] - ay;
    let dz = this.bz[i] - az;
    const len = Math.hypot(dx, dy, dz);
    if (len > 1e-6) {
      dx /= len;
      dy /= len;
      dz /= len;
    } else {
      dx = 0;
      dy = 1;
      dz = 0;
    }
    _v1.set(dx, dy, dz);
    _q1.setFromUnitVectors(_up, _v1);
    _v2.set((ax + this.bx[i]) * 0.5, (ay + this.by[i]) * 0.5, (az + this.bz[i]) * 0.5);
    _s1.set(w, len > 1e-4 ? len : 1e-4, w);
    _m1.compose(_v2, _q1, _s1);
    _m1.toArray(this.mesh.instanceMatrix.array, i * 16);
  }

  _copy(from, to) {
    this.ax[to] = this.ax[from];
    this.ay[to] = this.ay[from];
    this.az[to] = this.az[from];
    this.bx[to] = this.bx[from];
    this.by[to] = this.by[from];
    this.bz[to] = this.bz[from];
    this.w[to] = this.w[from];
    this.life[to] = this.life[from];
    this.dur[to] = this.dur[from];
    this.mode[to] = this.mode[from];
    this.gain[to] = this.gain[from];
    this.r[to] = this.r[from];
    this.g[to] = this.g[from];
    this.b[to] = this.b[from];
    const a = from * 4;
    const b = to * 4;
    this.tint[b] = this.tint[a];
    this.tint[b + 1] = this.tint[a + 1];
    this.tint[b + 2] = this.tint[a + 2];
  }

  update(dt) {
    let i = 0;
    while (i < this.n) {
      const life = this.life[i] - dt;
      if (life <= 0) {
        const last = --this.n;
        if (i !== last) this._copy(last, i);
        continue;
      }
      this.life[i] = life;
      const t = 1 - life / this.dur[i];
      const m = this.mode[i];
      let a;
      let w = this.w[i];
      if (m === 0) {
        a = (1 - t) * (1 - t);
        w *= 1 - 0.35 * t;
      } else if (m === 1) {
        a = (1 - t * t) * (0.8 + 0.2 * Math.sin(t * 50));
        w *= 1 - 0.6 * t;
      } else {
        a = (1 - t) * (0.55 + 0.45 * Math.sin(t * 120 + i * 1.7));
      }
      this.tint[i * 4 + 3] = a * this.gain[i];
      this._matrix(i, w);
      i++;
    }
    const mesh = this.mesh;
    mesh.count = this.n;
    mesh.visible = this.n > 0;
    if (this.n > 0) {
      mesh.instanceMatrix.needsUpdate = true;
      this.tintAttr.needsUpdate = true;
    }
  }

  clear() {
    this.n = 0;
    this.mesh.count = 0;
    this.mesh.visible = false;
  }

  dispose() {
    this.geo.dispose();
    this.mat.dispose();
    this.mesh.dispose();
  }
}

class SpritePool {
  constructor(scene, cap, texA, texB) {
    this.texA = texA;
    this.texB = texB;
    this.items = [];
    for (let i = 0; i < cap; i++) {
      const mat = new THREE.SpriteMaterial({
        map: texA,
        color: 0xffffff,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        fog: false,
      });
      const sp = new THREE.Sprite(mat);
      sp.visible = false;
      sp.renderOrder = 12;
      sp.name = 'fx_sprite';
      if (scene) scene.add(sp);
      this.items.push({ sp, mat, life: 0, dur: 1, s0: 1, s1: 1, a0: 1, mode: 0 });
    }
  }

  spawn(mode, x, y, z, hex, s0, s1, dur, alpha, rot, gain) {
    let it = null;
    let oldest = null;
    for (let i = 0; i < this.items.length; i++) {
      const c = this.items[i];
      if (!c.sp.visible) {
        it = c;
        break;
      }
      if (!oldest || c.life < oldest.life) oldest = c;
    }
    if (!it) it = oldest;
    if (!it) return;
    it.mode = mode;
    it.life = dur;
    it.dur = dur;
    it.s0 = s0;
    it.s1 = s1;
    it.a0 = alpha;
    it.mat.map = mode === 1 ? this.texB : this.texA;
    _c1.setHex(hexOf(hex, 0xffffff));
    it.mat.color.setRGB(_c1.r * gain, _c1.g * gain, _c1.b * gain);
    it.mat.rotation = rot;
    it.mat.opacity = alpha;
    it.sp.position.set(x, y, z);
    it.sp.scale.set(s0, s0, 1);
    it.sp.visible = true;
  }

  update(dt) {
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      if (!it.sp.visible) continue;
      const life = it.life - dt;
      if (life <= 0) {
        it.sp.visible = false;
        continue;
      }
      it.life = life;
      const t = 1 - life / it.dur;
      const e = 1 - (1 - t) * (1 - t);
      const s = it.s0 + (it.s1 - it.s0) * e;
      it.sp.scale.set(s, s, 1);
      it.mat.opacity = it.a0 * (it.mode === 1 ? (1 - t) * (1 - t) : 1 - t);
    }
  }

  clear() {
    for (let i = 0; i < this.items.length; i++) this.items[i].sp.visible = false;
  }

  dispose(scene) {
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      if (scene) scene.remove(it.sp);
      it.mat.dispose();
    }
  }
}

class DecalPool {
  constructor(cap, tex) {
    this.cap = cap;
    this.head = 0;
    this.geo = quad(1, 1, 0);
    this.tint = new Float32Array(cap * 4);
    this.cell = new Float32Array(cap);
    this.tintAttr = new THREE.InstancedBufferAttribute(this.tint, 4);
    this.cellAttr = new THREE.InstancedBufferAttribute(this.cell, 1);
    this.tintAttr.setUsage(THREE.DynamicDrawUsage);
    this.cellAttr.setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('aTint', this.tintAttr);
    this.geo.setAttribute('aCell', this.cellAttr);
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: tex } },
      vertexShader: DECAL_VS,
      fragmentShader: DECAL_FS,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.mesh = new THREE.InstancedMesh(this.geo, this.mat, cap);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.renderOrder = 5;
    this.mesh.name = 'fx_decals';
    this.age = new Float32Array(cap);
    this.dur = new Float32Array(cap).fill(1);
    this.a0 = new Float32Array(cap);
    for (let i = 0; i < cap; i++) {
      _m1.makeScale(0, 0, 0);
      _m1.toArray(this.mesh.instanceMatrix.array, i * 16);
    }
  }

  add(x, y, z, nx, ny, nz, cell, tr, tg, tb, size, alpha, dur) {
    const i = this.head;
    if (++this.head >= this.cap) this.head = 0;
    _v1.set(nx, ny, nz);
    _q1.setFromUnitVectors(_fw, _v1);
    _q2.setFromAxisAngle(_v1, Math.random() * TAU);
    _q1.premultiply(_q2);
    _v2.set(x + nx * 0.012, y + ny * 0.012, z + nz * 0.012);
    _s1.set(size, size, size);
    _m1.compose(_v2, _q1, _s1);
    _m1.toArray(this.mesh.instanceMatrix.array, i * 16);
    this.cell[i] = cell;
    const o = i * 4;
    this.tint[o] = tr;
    this.tint[o + 1] = tg;
    this.tint[o + 2] = tb;
    this.tint[o + 3] = alpha;
    this.a0[i] = alpha;
    this.age[i] = 0;
    this.dur[i] = dur;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.cellAttr.needsUpdate = true;
    this.tintAttr.needsUpdate = true;
    this.mesh.visible = true;
  }

  update(dt) {
    if (!this.mesh.visible) return;
    let any = false;
    for (let i = 0; i < this.cap; i++) {
      const a0 = this.a0[i];
      if (a0 <= 0) continue;
      const age = this.age[i] + dt;
      this.age[i] = age;
      const left = this.dur[i] - age;
      if (left <= 0) {
        this.a0[i] = 0;
        this.tint[i * 4 + 3] = 0;
        any = true;
      } else if (left < 2) {
        this.tint[i * 4 + 3] = a0 * (left / 2);
        any = true;
      }
    }
    if (any) this.tintAttr.needsUpdate = true;
  }

  clear() {
    for (let i = 0; i < this.cap; i++) {
      this.a0[i] = 0;
      this.tint[i * 4 + 3] = 0;
    }
    this.tintAttr.needsUpdate = true;
    this.mesh.visible = false;
  }

  dispose() {
    this.geo.dispose();
    this.mat.dispose();
    this.mesh.dispose();
  }
}

class DebrisPool {
  constructor(scene, cap) {
    this.cap = cap;
    this.n = 0;
    this.geos = [box(1, 1, 1), cone(0.5, 1, 4), cyl(0.5, 0.5, 1, 6)];
    this.fallback = new THREE.MeshStandardMaterial({ color: 0x5a5148, roughness: 0.8, metalness: 0.25 });
    this.meshes = [];
    for (let i = 0; i < cap; i++) {
      const m = new THREE.Mesh(this.geos[0], this.fallback);
      m.visible = false;
      m.castShadow = false;
      m.receiveShadow = false;
      m.name = 'fx_debris';
      if (scene) scene.add(m);
      this.meshes.push(m);
    }
    this.vel = new Float32Array(cap * 3);
    this.ang = new Float32Array(cap * 3);
    this.base = new Float32Array(cap * 3);
    this.life = new Float32Array(cap);
    this.floor = new Float32Array(cap);
    this.size = new Float32Array(cap);
  }

  material(matName) {
    const lib = G.mats;
    if (lib && typeof lib.get === 'function') {
      const m = lib.get(matName);
      if (m) return m;
    }
    return this.fallback;
  }

  spawn(x, y, z, count, matName, floorY) {
    const mat = this.material(matName);
    const floor = floorY == null ? -1e9 : floorY;
    for (let k = 0; k < count; k++) {
      let i;
      if (this.n < this.cap) {
        i = this.n++;
      } else {
        i = 0;
        let best = this.life[0];
        for (let j = 1; j < this.cap; j++) {
          if (this.life[j] < best) {
            best = this.life[j];
            i = j;
          }
        }
      }
      const m = this.meshes[i];
      m.geometry = this.geos[(Math.random() * this.geos.length) | 0];
      m.material = mat;
      const sy = Math.random() * 1.5 - 0.5;
      const sq = Math.sqrt(Math.max(0, 1 - Math.min(1, sy * sy)));
      const ph = Math.random() * TAU;
      const speed = 2 + Math.random() * 5.5;
      const p3 = i * 3;
      this.vel[p3] = Math.cos(ph) * sq * speed;
      this.vel[p3 + 1] = sy * speed + 1.5;
      this.vel[p3 + 2] = Math.sin(ph) * sq * speed;
      this.ang[p3] = (Math.random() - 0.5) * 24;
      this.ang[p3 + 1] = (Math.random() - 0.5) * 24;
      this.ang[p3 + 2] = (Math.random() - 0.5) * 24;
      const sz = 0.05 + Math.random() * 0.11;
      this.size[i] = sz;
      this.floor[i] = floor;
      this.life[i] = 1.4 + Math.random() * 1.2;
      m.position.set(x + (Math.random() - 0.5) * 0.2, y + (Math.random() - 0.5) * 0.2, z + (Math.random() - 0.5) * 0.2);
      m.rotation.set(Math.random() * TAU, Math.random() * TAU, Math.random() * TAU);
      const sx = sz * (0.6 + Math.random() * 0.8);
      const syy = sz * (0.4 + Math.random() * 0.6);
      const sz2 = sz * (0.6 + Math.random() * 0.8);
      this.base[p3] = sx;
      this.base[p3 + 1] = syy;
      this.base[p3 + 2] = sz2;
      m.scale.set(sx, syy, sz2);
      m.visible = true;
    }
  }

  _move(from, to) {
    const a = from * 3;
    const b = to * 3;
    this.vel[b] = this.vel[a];
    this.vel[b + 1] = this.vel[a + 1];
    this.vel[b + 2] = this.vel[a + 2];
    this.ang[b] = this.ang[a];
    this.ang[b + 1] = this.ang[a + 1];
    this.ang[b + 2] = this.ang[a + 2];
    this.base[b] = this.base[a];
    this.base[b + 1] = this.base[a + 1];
    this.base[b + 2] = this.base[a + 2];
    this.life[to] = this.life[from];
    this.floor[to] = this.floor[from];
    this.size[to] = this.size[from];
    const m = this.meshes[to];
    this.meshes[to] = this.meshes[from];
    this.meshes[from] = m;
  }

  update(dt) {
    const V = this.vel;
    const A = this.ang;
    let i = 0;
    while (i < this.n) {
      const life = this.life[i] - dt;
      if (life <= 0) {
        this.meshes[i].visible = false;
        const last = --this.n;
        if (i !== last) this._move(last, i);
        continue;
      }
      this.life[i] = life;
      const p3 = i * 3;
      const m = this.meshes[i];
      V[p3 + 1] -= 15 * dt;
      const p = m.position;
      p.x += V[p3] * dt;
      p.y += V[p3 + 1] * dt;
      p.z += V[p3 + 2] * dt;
      const fl = this.floor[i] + this.size[i] * 0.5;
      if (p.y < fl) {
        p.y = fl;
        if (V[p3 + 1] < 0) V[p3 + 1] = -V[p3 + 1] * 0.35;
        V[p3] *= 0.7;
        V[p3 + 2] *= 0.7;
        A[p3] *= 0.6;
        A[p3 + 1] *= 0.6;
        A[p3 + 2] *= 0.6;
      }
      const rot = m.rotation;
      rot.x += A[p3] * dt;
      rot.y += A[p3 + 1] * dt;
      rot.z += A[p3 + 2] * dt;
      if (life < 0.3) {
        const k = life / 0.3;
        const B = this.base;
        m.scale.set(B[p3] * k, B[p3 + 1] * k, B[p3 + 2] * k);
      }
      i++;
    }
  }

  clear() {
    for (let i = 0; i < this.cap; i++) this.meshes[i].visible = false;
    this.n = 0;
  }

  dispose(scene) {
    for (let i = 0; i < this.cap; i++) {
      if (scene) scene.remove(this.meshes[i]);
    }
    for (let i = 0; i < this.geos.length; i++) this.geos[i].dispose();
    this.fallback.dispose();
  }
}

class FlashPool {
  constructor(cap) {
    this.slots = [];
    for (let i = 0; i < cap; i++) {
      this.slots.push({
        on: false,
        t: 0,
        dur: 1,
        i0: 0,
        handle: null,
        desc: { x: 0, y: 0, z: 0, color: 0xffffff, intensity: 0, distance: 8, flicker: 0, enabled: true, priority: 3 },
      });
    }
  }

  add(pool, x, y, z, hex, intensity, dur) {
    let slot = null;
    let oldest = null;
    for (let i = 0; i < this.slots.length; i++) {
      const s = this.slots[i];
      if (!s.on) {
        slot = s;
        break;
      }
      if (!oldest || s.t > oldest.t) oldest = s;
    }
    if (!slot) {
      slot = oldest;
      this.release(slot);
    }
    if (!slot) return;
    const d = slot.desc;
    d.x = x;
    d.y = y;
    d.z = z;
    d.color = hex;
    d.intensity = intensity;
    d.distance = Math.min(26, 6 + intensity * 0.07);
    d.flicker = 0;
    d.enabled = true;
    d.priority = 3;
    slot.t = 0;
    slot.dur = dur > 0.01 ? dur : 0.01;
    slot.i0 = intensity;
    slot.handle = pool.add(d);
    slot.on = true;
  }

  release(slot) {
    if (slot.handle && typeof slot.handle.remove === 'function') slot.handle.remove();
    slot.handle = null;
    slot.on = false;
  }

  update(dt) {
    for (let i = 0; i < this.slots.length; i++) {
      const s = this.slots[i];
      if (!s.on) continue;
      s.t += dt;
      const k = 1 - s.t / s.dur;
      if (k <= 0) {
        this.release(s);
        continue;
      }
      s.desc.intensity = s.i0 * k * k;
      if (s.handle && typeof s.handle.set === 'function') s.handle.set(s.desc);
    }
  }

  clear() {
    for (let i = 0; i < this.slots.length; i++) {
      if (this.slots[i].on) this.release(this.slots[i]);
    }
  }
}

export class Effects {
  constructor(scene, particles, lights) {
    this.scene = scene || null;
    this.particles = particles || null;
    this.lights = lights || null;
    this.texFlash = makeFlashTexture();
    this.texRing = makeRingTexture();
    this.texDecal = makeDecalAtlas();
    this.lines = new LinePool(128);
    this.sprites = new SpritePool(this.scene, 12, this.texFlash, this.texRing);
    this.decals = new DecalPool(64, this.texDecal);
    this.debrisPool = new DebrisPool(this.scene, 80);
    this.flashes = new FlashPool(8);
    this.warnedFloor = false;
    if (this.scene) {
      this.scene.add(this.decals.mesh);
      this.scene.add(this.lines.mesh);
    }
  }

  update(dt) {
    const d = dt > 0 ? (dt > 0.25 ? 0.25 : dt) : 0;
    this.lines.update(d);
    this.sprites.update(d);
    this.decals.update(d);
    this.debrisPool.update(d);
    this.flashes.update(d);
  }

  tracer(from, to, colorHex = 0xffd9a0, width = 0.02) {
    const w = fin(width, 0.02) > 0 ? fin(width, 0.02) : 0.02;
    this.lines.add(vx(from, 0), vx(from, 1), vx(from, 2), vx(to, 0), vx(to, 1), vx(to, 2), hexOf(colorHex, 0xffd9a0), w, 0.06 + Math.random() * 0.04, 0, 2.2);
  }

  beam(from, to, colorHex = 0x5fe8ff, width = 0.06) {
    const w = fin(width, 0.06) > 0 ? fin(width, 0.06) : 0.06;
    const ax = vx(from, 0);
    const ay = vx(from, 1);
    const az = vx(from, 2);
    const bx = vx(to, 0);
    const by = vx(to, 1);
    const bz = vx(to, 2);
    const hex = hexOf(colorHex, 0x5fe8ff);
    this.lines.add(ax, ay, az, bx, by, bz, hex, w, 0.2, 1, 2.6);
    this.lines.add(ax, ay, az, bx, by, bz, 0xffffff, w * 0.35, 0.2, 1, 1.6);
    const p = this.particles;
    if (p) {
      _p[0] = bx;
      _p[1] = by;
      _p[2] = bz;
      _n[0] = ax - bx;
      _n[1] = ay - by;
      _n[2] = az - bz;
      p.emit(fill(_dFire, 6, 0.2, 0.45, 0.12, 0.3, 0.5, 2.5, 0.8, 0, 2, hex, hex, 0.8, 0, 0.05));
      _p[0] = (ax + bx) * 0.5;
      _p[1] = (ay + by) * 0.5;
      _p[2] = (az + bz) * 0.5;
      p.emit(fill(_dSpark, 5, 0.15, 0.35, 0.02, 0.05, 1, 4, 1, 4, 1, 0xffffff, hex, 1, 0, 0.1));
    }
  }

  lightning(from, to, colorHex = 0x9fe8ff) {
    const ax = vx(from, 0);
    const ay = vx(from, 1);
    const az = vx(from, 2);
    const bx = vx(to, 0);
    const by = vx(to, 1);
    const bz = vx(to, 2);
    const hex = hexOf(colorHex, 0x9fe8ff);
    let dx = bx - ax;
    let dy = by - ay;
    let dz = bz - az;
    const len = Math.hypot(dx, dy, dz);
    if (!(len > 1e-4)) return;
    dx /= len;
    dy /= len;
    dz /= len;
    let ux = -dz;
    let uy = 0;
    let uz = dx;
    if (Math.abs(dy) > 0.9) {
      ux = 1;
      uy = 0;
      uz = 0;
    }
    const ul = Math.hypot(ux, uy, uz) || 1;
    ux /= ul;
    uy /= ul;
    uz /= ul;
    const wx = dy * uz - dz * uy;
    const wy = dz * ux - dx * uz;
    const wz = dx * uy - dy * ux;
    const segs = 8 + ((Math.random() * 5) | 0);
    const amp = Math.min(0.9, len * 0.09);
    let px = ax;
    let py = ay;
    let pz = az;
    for (let k = 1; k <= segs; k++) {
      const t = k / segs;
      let qx = ax + (bx - ax) * t;
      let qy = ay + (by - ay) * t;
      let qz = az + (bz - az) * t;
      if (k < segs) {
        const a1 = (Math.random() - 0.5) * 2 * amp;
        const a2 = (Math.random() - 0.5) * 2 * amp;
        qx += ux * a1 + wx * a2;
        qy += uy * a1 + wy * a2;
        qz += uz * a1 + wz * a2;
      }
      this.lines.add(px, py, pz, qx, qy, qz, hex, 0.03 + len * 0.002, 0.12, 2, 2.8);
      px = qx;
      py = qy;
      pz = qz;
    }
    const p = this.particles;
    if (p) {
      _p[0] = bx;
      _p[1] = by;
      _p[2] = bz;
      _n[0] = -dx;
      _n[1] = -dy;
      _n[2] = -dz;
      p.emit(fill(_dSpark, 6, 0.15, 0.4, 0.02, 0.05, 2, 7, 0.7, 6, 1, 0xffffff, hex, 1, 0, 0.03));
    }
  }

  impact(point, normal, surface = 'stone') {
    const px = vx(point, 0);
    const py = vx(point, 1);
    const pz = vx(point, 2);
    let nx = vx(normal, 0);
    let ny = vx(normal, 1);
    let nz = vx(normal, 0);
    const nl = Math.hypot(nx, ny, nz);
    if (nl > 1e-6) {
      nx /= nl;
      ny /= nl;
      nz /= nl;
    } else {
      nx = 0;
      ny = 1;
      nz = 0;
    }
    const S = SURFACES[surface] || SURFACES.stone;
    _p[0] = px;
    _p[1] = py;
    _p[2] = pz;
    _n[0] = nx;
    _n[1] = ny;
    _n[2] = nz;
    const p = this.particles;
    if (p) {
      if (S.splash) p.splash(_p, 0.6);
      if (S.spark > 0) p.sparks(_p, _n, S.spark);
      if (S.dust > 0) p.emit(fill(_dDust, S.dust, 0.35, 0.9, 0.12, 0.45, 0.5, 2.2, 0.6, 0.4, 2.4, S.dustColor, S.dustColor, 0.4, 0, 0.03));
      if (S.chips > 0) p.emit(fill(_dChips, S.chips, 0.4, 0.9, 0.025, 0.06, 1.5, 5, 0.55, 12, 0.4, S.chipColor, S.chipColor, 1, 0.6, 0.02));
    }
    if (S.cell >= 0) {
      this.decals.add(px, py, pz, nx, ny, nz, S.cell, S.tint[0], S.tint[1], S.tint[2], S.size * (0.85 + 0.3 * Math.random()), S.alpha, 18 + Math.random() * 10);
    }
  }

  muzzleFlash(pos, dir, scale = 1) {
    const px = vx(pos, 0);
    const py = vx(pos, 1);
    const pz = vx(pos, 2);
    let dx = vx(dir, 0);
    let dy = vx(dir, 0);
    let dz = vx(dir, -1);
    const dl = Math.hypot(dx, dy, dz);
    if (dl > 1e-6) {
      dx /= dl;
      dy /= dl;
      dz /= dl;
    } else {
      dx = 0;
      dy = 0;
      dz = -1;
    }
    const s = fin(scale, 1) > 0 ? fin(scale, 1) : 1;
    this.sprites.spawn(0, px + dx * 0.14 * s, py + dy * 0.14 * s, pz + dz * 0.14 * s, 0xffd9a0, 0.26 * s, 0.6 * s, 0.06, 1, Math.random() * TAU, 2.4);
    _p[0] = px + dx * 0.35 * s;
    _p[1] = py + dy * 0.35 * s;
    _p[2] = pz + dz * 0.35 * s;
    this.lightFlash(_p, 0xffb060, 45 * s, 0.08);
    const p = this.particles;
    if (p) {
      _p[0] = px + dx * 0.1 * s;
      _p[1] = py + dy * 0.1 * s;
      _p[2] = pz + dz * 0.1 * s;
      _n[0] = dx;
      _n[1] = dy;
      _n[2] = dz;
      p.emit(fill(_dSpark, Math.max(1, Math.round(3 * s)), 0.08, 0.22, 0.015, 0.035, 4, 12, 0.22, 4, 2, 0xfff2c8, 0xff7a20, 1, 0, 0.01));
      p.emit(fill(_dSmoke, Math.max(1, Math.round(2 * s)), 0.5, 1.1, 0.1, 0.35, 0.4, 1.4, 0.3, -0.4, 2, 0x8a837a, 0xb0aaa2, 0.22, 0, 0.02));
    }
  }

  explosion(pos, radius = 4) {
    const r = fin(radius, 4) > 0 ? fin(radius, 4) : 4;
    const k = r / 4;
    const px = vx(pos, 0);
    const py = vx(pos, 1);
    const pz = vx(pos, 2);
    this.sprites.spawn(0, px, py, pz, 0xffe2b0, 0.5 * r, 1.5 * r, 0.14, 1, Math.random() * TAU, 2.6);
    this.sprites.spawn(1, px, py, pz, 0xffc890, 0.45 * r, 2.6 * r, 0.42, 0.7, Math.random() * TAU, 1.6);
    _p[0] = px;
    _p[1] = py + 0.2;
    _p[2] = pz;
    this.lightFlash(_p, 0xffa040, 260 * k, 0.55);
    const p = this.particles;
    if (p) {
      _n[0] = 0;
      _n[1] = 1;
      _n[2] = 0;
      p.emit(fill(_dFire, Math.round(26 * k), 0.22, 0.6, 0.5 * k, 1.4 * k, 0.8, 4.5 * k, 1, -1.2, 3.2, 0xfff0b0, 0xff5a10, 0.9, 0, 0.25 * k));
      p.emit(fill(_dSmoke, Math.round(20 * k), 1.1, 2.5, 0.6 * k, 1.9 * k, 0.5, 2.6 * k, 1, -0.7, 1.5, 0x26221e, 0x5a544c, 0.65, 0, 0.3 * k));
      p.emit(fill(_dSpark, Math.round(36 * k), 0.35, 1.1, 0.04, 0.1, 5, 15 * Math.sqrt(k), 1, 12, 1, 0xffe6a0, 0xff5a1a, 1, 0, 0.1));
      p.emit(fill(_dEmber, Math.round(18 * k), 0.8, 2.0, 0.03, 0.08, 1, 4.5, 1, 2.2, 1.2, 0xffb050, 0xff3a0a, 1, 0, 0.3 * k));
    }
    this.debris(pos, Math.round(5 + 3 * k), 'iron_rusty');
  }

  steamBurst(pos, dir, amount = 1) {
    const p = this.particles;
    if (!p) return;
    const a = fin(amount, 1) > 0 ? fin(amount, 1) : 1;
    p.steam(pos, dir, a * 3, 0.3);
    let dx = vx(dir, 0);
    let dy = vx(dir, 1);
    let dz = vx(dir, 0);
    const dl = Math.hypot(dx, dy, dz);
    if (dl > 1e-6) {
      dx /= dl;
      dy /= dl;
      dz /= dl;
    } else {
      dx = 0;
      dy = 1;
      dz = 0;
    }
    _p[0] = vx(pos, 0);
    _p[1] = vx(pos, 1);
    _p[2] = vx(pos, 2);
    _n[0] = dx;
    _n[1] = dy;
    _n[2] = dz;
    p.emit(fill(_dDrop, Math.round(8 * a), 0.3, 0.7, 0.02, 0.05, 2, 6, 0.4, 9.8, 0.5, 0xf2f8ff, 0xb8d0e6, 0.7, 0, 0.04));
  }

  debris(pos, count = 6, matName = 'iron', floorY = null) {
    const n = Math.round(fin(count, 6));
    if (n <= 0) return;
    const px = vx(pos, 0);
    const py = vx(pos, 1);
    const pz = vx(pos, 2);
    let floor = floorY;
    if (floor == null) floor = this._floorBelow(px, py, pz);
    this.debrisPool.spawn(px, py, pz, Math.min(n, this.debrisPool.cap), matName, floor);
  }

  _floorBelow(x, y, z) {
    const phys = G.physics;
    if (!phys || typeof phys.raycast !== 'function') return null;
    try {
      _v3.set(x, y + 0.05, z);
      _v1.set(0, -1, 0);
      const hit = phys.raycast(_v3, _v1, 8, 'solid');
      if (hit && hit.point) {
        const hy = vx(hit.point, NaN);
        if (hy === hy) return hy;
      }
    } catch (e) {
      if (!this.warnedFloor) {
        this.warnedFloor = true;
        console.warn('[fx] не удалось определить пол для обломков:', e);
      }
    }
    return null;
  }

  lightFlash(pos, colorHex = 0xffc878, intensity = 40, duration = 0.12) {
    const pool = this.lights || G.lights;
    if (!pool || typeof pool.add !== 'function') return;
    const i0 = fin(intensity, 40);
    if (!(i0 > 0)) return;
    this.flashes.add(pool, vx(pos, 0), vx(pos, 1), vx(pos, 2), hexOf(colorHex, 0xffc878), i0, fin(duration, 0.12));
  }

  shake(amount, duration = 0.3) {
    const b = G.bus;
    if (!b || typeof b.emit !== 'function') return;
    b.emit('fx:shake', { amount: fin(amount, 0.3), duration: fin(duration, 0.3) });
  }

  clear() {
    this.lines.clear();
    this.sprites.clear();
    this.decals.clear();
    this.debrisPool.clear();
    this.flashes.clear();
  }

  dispose() {
    const scene = this.scene;
    if (scene) {
      scene.remove(this.lines.mesh);
      scene.remove(this.decals.mesh);
    }
    this.lines.dispose();
    this.decals.dispose();
    this.sprites.dispose(scene);
    this.debrisPool.dispose(scene);
    this.texFlash.dispose();
    this.texRing.dispose();
    this.texDecal.dispose();
  }
}
