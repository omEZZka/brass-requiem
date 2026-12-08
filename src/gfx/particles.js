
import * as THREE from 'three';
import { G } from '../core/globals.js';
import { TAU, DEG, clamp01, fbm2 } from '../core/mathutil.js';

const POINT_VS = `
precision highp float;

attribute vec3 aColorA;
attribute vec3 aColorB;
attribute vec4 aParams;
attribute vec4 aMisc;

uniform float uScale;
uniform float uMaxSize;
uniform float uTime;
uniform float uFogDensity;
uniform float uFogMix;
uniform vec3 uFogColor;

varying vec4 vColor;
varying vec3 vCell;

void main() {
  vColor = vec4(0.0);
  vCell = vec3(0.0);
  gl_PointSize = 0.0;
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  float age = aParams.x;
  if (age >= 1.0) return;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float dist = max(-mv.z, 0.05);
  float size = mix(aParams.y, aParams.z, age);
  gl_PointSize = clamp(size * uScale / dist, 1.0, uMaxSize);
  gl_Position = projectionMatrix * mv;
  float env = smoothstep(0.0, 0.08, age) * (1.0 - smoothstep(0.55, 1.0, age));
  float flick = 1.0 - aMisc.w * (0.5 + 0.5 * sin(uTime * 21.0 + aMisc.z * 43.0));
  float nearFade = smoothstep(0.12, 0.7, dist);
  float fog = exp(-uFogDensity * uFogDensity * dist * dist);
  vec3 col = mix(aColorA, aColorB, age);
  col = mix(col, uFogColor, (1.0 - fog) * uFogMix);
  float alpha = mix(aMisc.x, aMisc.y, age) * env * flick * nearFade * mix(fog, 1.0, uFogMix);
  vColor = vec4(col, alpha);
  vCell = vec3(mod(aParams.w, 2.0) * 0.5, floor(aParams.w * 0.5) * 0.5, aMisc.z);
}
`;

const POINT_FS = `
precision highp float;

uniform sampler2D uMap;

varying vec4 vColor;
varying vec3 vCell;

void main() {
  vec2 pc = gl_PointCoord - 0.5;
  float c = cos(vCell.z);
  float s = sin(vCell.z);
  pc = vec2(c * pc.x - s * pc.y, s * pc.x + c * pc.y) + 0.5;
  if (pc.x < 0.0 || pc.x > 1.0 || pc.y < 0.0 || pc.y > 1.0) discard;
  float a = texture2D(uMap, vCell.xy + pc * 0.5).r;
  gl_FragColor = vec4(vColor.rgb, vColor.a * a);
  #include <colorspace_fragment>
}
`;

const KINDS = {
  soft: { add: true, frame: 0, grow: 1.25, flick: 0 },
  spark: { add: true, frame: 2, grow: 0.55, flick: 0 },
  ember: { add: true, frame: 0, grow: 0.8, flick: 0.65 },
  smoke: { add: false, frame: 1, grow: 1.9, flick: 0 },
  steam: { add: false, frame: 1, grow: 2.3, flick: 0 },
  dust: { add: false, frame: 1, grow: 1.6, flick: 0 },
  debris: { add: false, frame: 3, grow: 1.0, flick: 0 },
};

const KIND_DEFAULTS = {
  soft: { life: [0.3, 0.7], size: [0.2, 0.5], speed: [0.2, 1.2], spread: 0.6, gravity: 0, drag: 1.5, color: [0xffe0a0, 0xff8030], alpha: [0.9, 0] },
  spark: { life: [0.25, 0.6], size: [0.03, 0.07], speed: [3, 9], spread: 0.35, gravity: 9, drag: 0.8, color: [0xfff0c0, 0xff7020], alpha: [1, 0] },
  ember: { life: [0.8, 2.0], size: [0.03, 0.08], speed: [0.3, 1.5], spread: 0.7, gravity: -0.6, drag: 0.6, color: [0xffb040, 0xff3008], alpha: [1, 0] },
  smoke: { life: [1.2, 2.6], size: [0.5, 1.6], speed: [0.3, 1.2], spread: 0.8, gravity: -0.5, drag: 1.2, color: [0x2e2a26, 0x6a645c], alpha: [0.6, 0] },
  steam: { life: [0.8, 1.6], size: [0.25, 1.1], speed: [1.2, 3.2], spread: 0.25, gravity: -1.2, drag: 1.6, color: [0xf2f4f6, 0xc8ccd0], alpha: [0.5, 0] },
  dust: { life: [0.5, 1.2], size: [0.2, 0.7], speed: [0.4, 1.6], spread: 0.7, gravity: 0.4, drag: 2.2, color: [0x8a7d6c, 0xa89c8c], alpha: [0.45, 0] },
  debris: { life: [0.6, 1.2], size: [0.04, 0.1], speed: [2, 6], spread: 0.5, gravity: 12, drag: 0.3, color: [0x4a443c, 0x3a3632], alpha: [1, 0] },
};

const fin = (v, d) => (typeof v === 'number' && v === v && v !== Infinity && v !== -Infinity ? v : d);
const vx = (v, d) => (v == null ? d : typeof v === 'number' ? (v === v ? v : d) : v.x !== undefined ? v.x : v[0] !== undefined ? v[0] : d);
const hexOf = (v, d) => (typeof v === 'number' && v === v ? v : v && v.isColor ? v.getHex() : d);
const pairA = (v, d) => (v == null ? d : typeof v === 'number' ? (v === v ? v : d) : v[0] !== undefined ? v[0] : d);
const pairB = (v, d) => (v == null ? d : typeof v === 'number' ? (v === v ? v : d) : v[1] !== undefined ? v[1] : d);

const _colA = new THREE.Color();
const _colB = new THREE.Color();
const _dir = [0, 1, 0];
const _L = [0, 0];
const _S = [0, 0];
const _V = [0, 0];
const _C = [0, 0];
const _A = [0, 0];
const _desc = {
  pos: null,
  count: 0,
  life: _L,
  size: _S,
  speed: _V,
  dir: _dir,
  spread: 0,
  gravity: 0,
  drag: 0,
  color: _C,
  alpha: _A,
  kind: 'soft',
  radius: 0,
};

function resolveArgs(dir, amount, defAmount) {
  let amt = defAmount;
  let d = dir;
  if (typeof dir === 'number') {
    amt = dir;
    d = null;
  } else if (typeof amount === 'number') {
    amt = amount;
  }
  if (!(amt === amt) || amt < 0) amt = defAmount;
  _dir[0] = vx(d, 0);
  _dir[1] = vx(d, 1);
  _dir[2] = vx(d, 0);
  return amt;
}

function setDesc(pos, count, lifeA, lifeB, sizeA, sizeB, speedA, speedB, spread, gravity, drag, colA, colB, alphaA, alphaB, kind, radius) {
  _desc.pos = pos;
  _desc.count = count;
  _L[0] = lifeA;
  _L[1] = lifeB;
  _S[0] = sizeA;
  _S[1] = sizeB;
  _V[0] = speedA;
  _V[1] = speedB;
  _desc.spread = spread;
  _desc.gravity = gravity;
  _desc.drag = drag;
  _C[0] = colA;
  _C[1] = colB;
  _A[0] = alphaA;
  _A[1] = alphaB;
  _desc.kind = kind;
  _desc.radius = radius;
  return _desc;
}

function makeAtlas() {
  const cell = 64;
  const size = cell * 2;
  const data = new Uint8Array(size * size);
  for (let cy = 0; cy < 2; cy++) {
    for (let cx = 0; cx < 2; cx++) {
      const idx = cy * 2 + cx;
      for (let y = 0; y < cell; y++) {
        for (let x = 0; x < cell; x++) {
          const u = ((x + 0.5) / cell) * 2 - 1;
          const v = ((y + 0.5) / cell) * 2 - 1;
          const r = Math.hypot(u, v);
          let a = 0;
          if (idx === 0) {
            const k = Math.max(0, 1 - r);
            a = k * k * (0.55 + 0.45 * k);
          } else if (idx === 1) {
            const k = clamp01((1 - r) * 1.45);
            const n = fbm2(u * 2.3 + 7.3, v * 2.3 + 3.1, 3, 11);
            a = Math.pow(k, 1.25) * (0.3 + 0.95 * n);
          } else if (idx === 2) {
            a = 0.95 * Math.exp(-r * r * 26) + 0.42 * Math.exp(-r * r * 5.5);
          } else {
            const k = clamp01((1 - r) * 2.4);
            const n = fbm2(u * 3.6 + 1.7, v * 3.6 + 9.2, 2, 23);
            a = Math.min(1, k * k * (1.1 + 1.0 * n));
          }
          const edge = clamp01((1 - Math.max(Math.abs(u), Math.abs(v))) * 12);
          data[(cy * cell + y) * size + cx * cell + x] = Math.round(clamp01(a) * edge * 255);
        }
      }
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RedFormat, THREE.UnsignedByteType);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

class Layer {
  constructor(cap, additive, uniforms) {
    this.cap = cap;
    this.additive = additive;
    this.start = 0;
    this.head = 0;
    this.len = 0;
    this.alive = 0;
    this.pos = new Float32Array(cap * 3);
    this.vel = new Float32Array(cap * 3);
    this.life = new Float32Array(cap);
    this.grav = new Float32Array(cap);
    this.drag = new Float32Array(cap);
    this.params = new Float32Array(cap * 4);
    this.misc = new Float32Array(cap * 4);
    this.colA = new Float32Array(cap * 3);
    this.colB = new Float32Array(cap * 3);
    for (let i = 0; i < cap; i++) this.params[i * 4] = 1;

    const geo = new THREE.BufferGeometry();
    this.aPos = new THREE.BufferAttribute(this.pos, 3);
    this.aParams = new THREE.BufferAttribute(this.params, 4);
    this.aMisc = new THREE.BufferAttribute(this.misc, 4);
    this.aColA = new THREE.BufferAttribute(this.colA, 3);
    this.aColB = new THREE.BufferAttribute(this.colB, 3);
    this.attrs = [this.aPos, this.aParams, this.aColA, this.aColB, this.aMisc];
    this.sizes = [3, 4, 3, 3, 4];
    this.ranges = [];
    for (let i = 0; i < this.attrs.length; i++) {
      this.attrs[i].setUsage(THREE.DynamicDrawUsage);
      this.ranges.push([
        { start: 0, count: 0 },
        { start: 0, count: 0 },
      ]);
    }
    this.staticDirty = false;
    geo.setAttribute('position', this.aPos);
    geo.setAttribute('aParams', this.aParams);
    geo.setAttribute('aColorA', this.aColA);
    geo.setAttribute('aColorB', this.aColB);
    geo.setAttribute('aMisc', this.aMisc);
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 1e5);

    this.material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: POINT_VS,
      fragmentShader: POINT_FS,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.points = new THREE.Points(geo, this.material);
    this.points.frustumCulled = false;
    this.points.visible = false;
    this.points.renderOrder = additive ? 11 : 10;
    this.points.name = additive ? 'particles_add' : 'particles_alpha';
  }

  spawn() {
    if (this.len >= this.cap) {
      if (this.params[this.start * 4] < 1) this.alive--;
      if (++this.start === this.cap) this.start = 0;
      this.len--;
    }
    const i = this.head;
    this.len++;
    if (++this.head === this.cap) this.head = 0;
    this.alive++;
    return i;
  }

  update(dt) {
    const cap = this.cap;
    const P = this.params;
    const pos = this.pos;
    const vel = this.vel;
    const life = this.life;
    const grav = this.grav;
    const drag = this.drag;
    let i = this.start;
    let n = this.len;
    let alive = 0;
    while (n > 0) {
      const o = i * 4;
      const a = P[o];
      if (a < 1) {
        const lf = life[i];
        const na = lf > 0 ? a + dt / lf : 1;
        if (na >= 1) {
          P[o] = 1;
        } else {
          P[o] = na;
          const p3 = i * 3;
          const f = drag[i] > 0 ? Math.exp(-drag[i] * dt) : 1;
          const vx_ = vel[p3] * f;
          const vy_ = (vel[p3 + 1] - grav[i] * dt) * f;
          const vz_ = vel[p3 + 2] * f;
          vel[p3] = vx_;
          vel[p3 + 1] = vy_;
          vel[p3 + 2] = vz_;
          pos[p3] += vx_ * dt;
          pos[p3 + 1] += vy_ * dt;
          pos[p3 + 2] += vz_ * dt;
          alive++;
        }
      }
      if (++i === cap) i = 0;
      n--;
    }
    let adv = 0;
    while (adv < this.len && P[this.start * 4] >= 1) {
      if (++this.start === cap) this.start = 0;
      adv++;
    }
    this.len -= adv;
    this.alive = alive;
  }

  flush() {
    const n = this.len;
    this.points.visible = n > 0;
    if (n === 0) return;
    const full = n > this.cap * 0.7;
    for (let k = 0; k < this.attrs.length; k++) {
      const at = this.attrs[k];
      at.clearUpdateRanges();
      if (!full) {
        const sz = this.sizes[k];
        const end = this.start + n;
        if (end <= this.cap) {
          at.addUpdateRange(this.start * sz, n * sz);
        } else {
          at.addUpdateRange(this.start * sz, (this.cap - this.start) * sz);
          at.addUpdateRange(0, (end - this.cap) * sz);
        }
      }
      at.needsUpdate = true;
    }
  }

  clear() {
    this.start = 0;
    this.head = 0;
    this.len = 0;
    this.alive = 0;
    const P = this.params;
    for (let i = 0; i < this.cap; i++) P[i * 4] = 1;
    for (let k = 0; k < this.attrs.length; k++) {
      this.attrs[k].clearUpdateRanges();
      this.attrs[k].needsUpdate = true;
    }
    this.points.visible = false;
  }

  dispose() {
    this.points.geometry.dispose();
    this.material.dispose();
  }
}

export class Particles {
  constructor(scene, max = 3000) {
    const total = Math.max(64, Math.floor(fin(max, 3000)));
    const addCap = Math.ceil(total * 0.6);
    this.scene = scene || null;
    this.max = total;
    this.density = 1;
    this.time = 0;
    this.warned = {};
    this.atlas = makeAtlas();
    this.u = {
      uScale: { value: 600 },
      uMaxSize: { value: 512 },
      uTime: { value: 0 },
      uFogDensity: { value: 0 },
      uFogColor: { value: new THREE.Color(0x000000) },
    };
    this.add = new Layer(addCap, true, {
      uMap: { value: this.atlas },
      uScale: this.u.uScale,
      uMaxSize: this.u.uMaxSize,
      uTime: this.u.uTime,
      uFogDensity: this.u.uFogDensity,
      uFogColor: this.u.uFogColor,
      uFogMix: { value: 0 },
    });
    this.alpha = new Layer(Math.max(16, total - addCap), false, {
      uMap: { value: this.atlas },
      uScale: this.u.uScale,
      uMaxSize: this.u.uMaxSize,
      uTime: this.u.uTime,
      uFogDensity: this.u.uFogDensity,
      uFogColor: this.u.uFogColor,
      uFogMix: { value: 1 },
    });
    this.objects = [this.alpha.points, this.add.points];
    if (scene) {
      scene.add(this.alpha.points);
      scene.add(this.add.points);
    }
  }

  get activeCount() {
    return this.add.alive + this.alpha.alive;
  }

  setDensity(k) {
    this.density = clamp01(fin(k, 1));
  }

  emit(desc) {
    if (!desc) return 0;
    const kn = typeof desc.kind === 'string' ? desc.kind : 'soft';
    let K = KINDS[kn];
    let D = KIND_DEFAULTS[kn];
    if (!K) {
      if (!this.warned[kn]) {
        this.warned[kn] = true;
        console.warn(`[particles] неизвестный kind "${kn}", используется soft`);
      }
      K = KINDS.soft;
      D = KIND_DEFAULTS.soft;
    }
    const layer = K.add ? this.add : this.alpha;
    const want = Math.round(fin(desc.count, 1) * this.density);
    const n = want > layer.cap ? layer.cap : want > 0 ? want : 0;
    if (n <= 0) return 0;

    const lifeA = Math.max(0.01, pairA(desc.life, D.life[0]));
    const lifeB = Math.max(lifeA, pairB(desc.life, D.life[1]));
    const sizeA = Math.max(0, pairA(desc.size, D.size[0]));
    const sizeB = Math.max(sizeA, pairB(desc.size, D.size[1]));
    const speedA = Math.max(0, pairA(desc.speed, D.speed[0]));
    const speedB = Math.max(speedA, pairB(desc.speed, D.speed[1]));
    const spread = clamp01(fin(desc.spread, D.spread));
    const gravity = fin(desc.gravity, D.gravity);
    const drag = Math.max(0, fin(desc.drag, D.drag));
    const alphaA = clamp01(pairA(desc.alpha, D.alpha[0]));
    const alphaB = clamp01(pairB(desc.alpha, D.alpha[1]));
    const radius = Math.max(0, fin(desc.radius, 0));
    _colA.setHex(hexOf(desc.color && desc.color[0] !== undefined ? desc.color[0] : desc.color, D.color[0]));
    _colB.setHex(hexOf(desc.color && desc.color[1] !== undefined ? desc.color[1] : desc.color, D.color[1]));
    const cAr = _colA.r;
    const cAg = _colA.g;
    const cAb = _colA.b;
    const cBr = _colB.r;
    const cBg = _colB.g;
    const cBb = _colB.b;

    const px = vx(desc.pos, 0);
    const py = vx(desc.pos, 1);
    const pz = vx(desc.pos, 2);

    let ax = vx(desc.dir, 0);
    let ay = vx(desc.dir, 1);
    let az = vx(desc.dir, 0);
    const al = Math.hypot(ax, ay, az);
    if (al > 1e-6) {
      ax /= al;
      ay /= al;
      az /= al;
    } else {
      ax = 0;
      ay = 1;
      az = 0;
    }
    let ux = -az;
    let uy = 0;
    let uz = ax;
    if (Math.abs(ay) > 0.9) {
      ux = 1;
      uy = 0;
      uz = 0;
    }
    const ul = Math.hypot(ux, uy, uz) || 1;
    ux /= ul;
    uy /= ul;
    uz /= ul;
    const wx = ay * uz - az * uy;
    const wy = az * ux - ax * uz;
    const wz = ax * uy - ay * ux;
    const cosMax = Math.cos(spread * Math.PI);

    const pos = layer.pos;
    const vel = layer.vel;
    const life = layer.life;
    const grav = layer.grav;
    const drg = layer.drag;
    const P = layer.params;
    const M = layer.misc;
    const CA = layer.colA;
    const CB = layer.colB;
    const frame = K.frame;
    const grow = K.grow;
    const flick = K.flick;

    for (let i = 0; i < n; i++) {
      const s = layer.spawn();
      const p3 = s * 3;
      const o = s * 4;
      const cs = 1 - Math.random() * (1 - cosMax);
      const sn = Math.sqrt(cs > 1 ? 0 : 1 - cs * cs);
      const ph = Math.random() * TAU;
      const cp = Math.cos(ph) * sn;
      const sp = Math.sin(ph) * sn;
      const dx = ax * cs + ux * cp + wx * sp;
      const dy = ay * cs + uy * cp + wy * sp;
      const dz = az * cs + uz * cp + wz * sp;
      const speed = speedA + (speedB - speedA) * Math.random();
      const sz = sizeA + (sizeB - sizeA) * Math.random();
      let ox = 0;
      let oy = 0;
      let oz = 0;
      if (radius > 0) {
        const u = Math.random() * 2 - 1;
        const sq = Math.sqrt(1 - u * u);
        const rr = radius * Math.cbrt(Math.random());
        const pa = Math.random() * TAU;
        ox = rr * sq * Math.cos(pa);
        oy = rr * u;
        oz = rr * sq * Math.sin(pa);
      }
      pos[p3] = px + ox;
      pos[p3 + 1] = py + oy;
      pos[p3 + 2] = pz + oz;
      vel[p3] = dx * speed;
      vel[p3 + 1] = dy * speed;
      vel[p3 + 2] = dz * speed;
      life[s] = lifeA + (lifeB - lifeA) * Math.random();
      grav[s] = gravity;
      drg[s] = drag;
      P[o] = 0;
      P[o + 1] = sz;
      P[o + 2] = sz * grow;
      P[o + 3] = frame;
      M[o] = alphaA;
      M[o + 1] = alphaB;
      M[o + 2] = Math.random() * TAU;
      M[o + 3] = flick;
      CA[p3] = cAr;
      CA[p3 + 1] = cAg;
      CA[p3 + 2] = cAb;
      CB[p3] = cBr;
      CB[p3 + 1] = cBg;
      CB[p3 + 2] = cBb;
    }
    return n;
  }

  steam(pos, dir, amount = 1, spread = 0.22) {
    const a = resolveArgs(dir, amount, 1);
    return this.emit(setDesc(pos, 12 * a, 0.9, 1.7, 0.2, 1.15, 1.4, 3.4, spread, -1.1, 1.5, 0xf4f7f9, 0xc2c9cf, 0.5, 0, 'steam', 0.04));
  }

  smoke(pos, dir, amount = 1) {
    const a = resolveArgs(dir, amount, 1);
    return this.emit(setDesc(pos, 9 * a, 1.3, 2.6, 0.5, 1.7, 0.4, 1.4, 0.7, -0.6, 1.2, 0x2a2622, 0x5c5650, 0.55, 0, 'smoke', 0.1));
  }

  sparks(pos, dir, count = 12) {
    const a = resolveArgs(dir, count, 12);
    return this.emit(setDesc(pos, a, 0.2, 0.55, 0.025, 0.06, 4, 11, 0.3, 10, 0.8, 0xfff2c8, 0xff6a18, 1, 0, 'spark', 0.01));
  }

  embers(pos, dir, amount = 1) {
    const a = resolveArgs(dir, amount, 1);
    return this.emit(setDesc(pos, 8 * a, 0.9, 2.2, 0.03, 0.08, 0.3, 1.4, 0.8, -0.7, 0.6, 0xffb040, 0xff3008, 1, 0, 'ember', 0.15));
  }

  dust(pos, dir, amount = 1) {
    const a = resolveArgs(dir, amount, 1);
    return this.emit(setDesc(pos, 8 * a, 0.5, 1.3, 0.18, 0.75, 0.4, 1.8, 0.75, 0.3, 2.4, 0x8c7f6e, 0xa99d8d, 0.42, 0, 'dust', 0.08));
  }

  splash(pos, dir, amount = 1) {
    const a = resolveArgs(dir, amount, 1);
    const n = this.emit(setDesc(pos, 10 * a, 0.35, 0.8, 0.04, 0.12, 1.5, 4.5, 0.45, 9.8, 0.4, 0xe6f4ff, 0xa8c8e8, 0.7, 0, 'dust', 0.06));
    this.emit(setDesc(pos, 3 * a, 0.4, 0.8, 0.25, 0.6, 0.3, 1.0, 0.6, 0.5, 2.0, 0xdcefff, 0xa8c4dc, 0.3, 0, 'steam', 0.08));
    return n;
  }

  update(dt, camera) {
    const d = dt > 0 ? (dt > 0.25 ? 0.25 : dt) : 0;
    this.time += d;
    this.u.uTime.value = this.time;

    const cam = camera || G.camera;
    let h = 0;
    const r = G.renderer;
    if (r && r.domElement && r.domElement.height > 0) h = r.domElement.height;
    else if (typeof window !== 'undefined' && window.innerHeight > 0) h = window.innerHeight * (window.devicePixelRatio || 1);
    if (!(h > 0)) h = 720;
    let fov = 60;
    if (cam && cam.isPerspectiveCamera && cam.fov > 5 && cam.fov < 175) fov = cam.fov;
    const scale = (h * 0.5) / Math.tan(fov * 0.5 * DEG);
    if (scale > 0 && scale < 1e7) this.u.uScale.value = scale;
    const maxPx = h * 0.75;
    this.u.uMaxSize.value = maxPx > 512 ? 512 : maxPx > 64 ? maxPx : 64;

    const scene = this.scene || G.scene;
    const fog = scene ? scene.fog : null;
    if (fog && fog.isFogExp2) {
      this.u.uFogDensity.value = fog.density;
      this.u.uFogColor.value.copy(fog.color);
    } else {
      this.u.uFogDensity.value = 0;
      if (fog && fog.color) this.u.uFogColor.value.copy(fog.color);
    }

    this.add.update(d);
    this.add.flush();
    this.alpha.update(d);
    this.alpha.flush();
  }

  clear() {
    this.add.clear();
    this.alpha.clear();
  }

  dispose() {
    const scene = this.scene || G.scene;
    if (scene) {
      scene.remove(this.add.points);
      scene.remove(this.alpha.points);
    }
    this.add.dispose();
    this.alpha.dispose();
    this.atlas.dispose();
  }
}
