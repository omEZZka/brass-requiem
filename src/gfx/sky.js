
import * as THREE from 'three';
import * as geom from './geom.js';
import { RNG, TAU, clamp01 } from '../core/mathutil.js';

export const SKY_PRESETS = [
  'sunset_amber',
  'overcast_industrial',
  'night_garden',
  'storm',
  'underground',
  'golden',
  'interior_warm',
  'interior_cold',
];

const PRESET_DEFS = {
  sunset_amber: {
    zenith: 0x1d2a4d,
    horizon: 0xe8833a,
    ground: 0x2b1a14,
    fog: 0x9a5a34,
    fogDensity: 0.012,
    ambient: 1.0,
    exposure: 1.1,
    sunDir: [0.62, 0.2, -0.76],
    sunColor: 0xffa25e,
    sunIntensity: 2.4,
    sky: 0xffc48a,
    groundLight: 0x4a3024,
    hemi: 0.55,
    skyline: true,
    clouds: 0.5,
    stars: 0.0,
    moon: 0,
    sea: 1.0,
    cloudColor: 0xffb07a,
    cloudShade: 0x5a3340,
    silhouette: 0x1a1016,
    silhouetteLit: 0x5e2f24,
    window: 0xffc46a,
    windowAmount: 0.45,
    sunDisc: 5.0,
    sunSize: 0.045,
    sunHalo: 1.0,
    envIntensity: 0.55,
    indoor: false,
  },
  overcast_industrial: {
    zenith: 0x4a5450,
    horizon: 0x8a8f7c,
    ground: 0x2a2c28,
    fog: 0x6c7062,
    fogDensity: 0.02,
    ambient: 1.1,
    exposure: 1.0,
    sunDir: [0.3, 0.75, -0.4],
    sunColor: 0xcfd6c0,
    sunIntensity: 1.1,
    sky: 0xa9b3a6,
    groundLight: 0x3a3a34,
    hemi: 0.85,
    skyline: true,
    clouds: 0.85,
    stars: 0.0,
    moon: 0,
    sea: 0.7,
    cloudColor: 0x8f9688,
    cloudShade: 0x3e443f,
    silhouette: 0x16191a,
    silhouetteLit: 0x33383a,
    window: 0xffb060,
    windowAmount: 0.3,
    sunDisc: 0.6,
    sunSize: 0.05,
    sunHalo: 0.35,
    envIntensity: 0.6,
    indoor: false,
  },
  night_garden: {
    zenith: 0x050b16,
    horizon: 0x12303a,
    ground: 0x06100f,
    fog: 0x0c1e24,
    fogDensity: 0.014,
    ambient: 0.8,
    exposure: 1.25,
    sunDir: [-0.45, 0.55, -0.7],
    sunColor: 0x9fd0e8,
    sunIntensity: 0.9,
    sky: 0x2a5560,
    groundLight: 0x0c1a16,
    hemi: 0.5,
    skyline: true,
    clouds: 0.35,
    stars: 1.0,
    moon: 1,
    sea: 0.8,
    cloudColor: 0x3a5a66,
    cloudShade: 0x0a1620,
    silhouette: 0x060c12,
    silhouetteLit: 0x142834,
    window: 0xffc878,
    windowAmount: 0.5,
    sunDisc: 2.2,
    sunSize: 0.06,
    sunHalo: 0.6,
    envIntensity: 0.4,
    indoor: false,
  },
  storm: {
    zenith: 0x14181c,
    horizon: 0x3a4248,
    ground: 0x101214,
    fog: 0x23282c,
    fogDensity: 0.026,
    ambient: 0.9,
    exposure: 1.15,
    sunDir: [0.2, 0.6, 0.6],
    sunColor: 0x8fa0b0,
    sunIntensity: 0.6,
    sky: 0x4a545c,
    groundLight: 0x1a1c1e,
    hemi: 0.6,
    skyline: true,
    clouds: 1.0,
    stars: 0.0,
    moon: 0,
    sea: 0.9,
    cloudColor: 0x4e565e,
    cloudShade: 0x15181c,
    silhouette: 0x0a0c0e,
    silhouetteLit: 0x20262c,
    window: 0xffb45a,
    windowAmount: 0.35,
    sunDisc: 0.2,
    sunSize: 0.05,
    sunHalo: 0.2,
    envIntensity: 0.45,
    indoor: false,
  },
  underground: {
    zenith: 0x050403,
    horizon: 0x120c08,
    ground: 0x050403,
    fog: 0x120c08,
    fogDensity: 0.03,
    ambient: 0.6,
    exposure: 1.2,
    sunDir: [0.0, 1.0, 0.0],
    sunColor: 0x6a5a4a,
    sunIntensity: 0.15,
    sky: 0x2a2018,
    groundLight: 0x120c08,
    hemi: 0.35,
    skyline: false,
    clouds: 0.0,
    stars: 0.0,
    moon: 0,
    sea: 0.0,
    cloudColor: 0x1a1410,
    cloudShade: 0x080605,
    silhouette: 0x050403,
    silhouetteLit: 0x120c08,
    window: 0xffb060,
    windowAmount: 0.0,
    sunDisc: 0.0,
    sunSize: 0.05,
    sunHalo: 0.0,
    envIntensity: 0.25,
    indoor: true,
  },
  golden: {
    zenith: 0x3a5a8a,
    horizon: 0xffc070,
    ground: 0x3a2a20,
    fog: 0xd09a58,
    fogDensity: 0.008,
    ambient: 1.1,
    exposure: 1.15,
    sunDir: [0.5, 0.35, 0.6],
    sunColor: 0xffd08a,
    sunIntensity: 3.0,
    sky: 0xffe0b0,
    groundLight: 0x4a3a2a,
    hemi: 0.6,
    skyline: true,
    clouds: 0.4,
    stars: 0.0,
    moon: 0,
    sea: 1.0,
    cloudColor: 0xffe2b0,
    cloudShade: 0x8a5a48,
    silhouette: 0x241820,
    silhouetteLit: 0x8a5a38,
    window: 0xffd070,
    windowAmount: 0.4,
    sunDisc: 6.0,
    sunSize: 0.05,
    sunHalo: 1.1,
    envIntensity: 0.7,
    indoor: false,
  },
  interior_warm: {
    zenith: 0x1a120c,
    horizon: 0x2a1c12,
    ground: 0x120c08,
    fog: 0x1e140d,
    fogDensity: 0.02,
    ambient: 0.8,
    exposure: 1.2,
    sunDir: [0.3, 0.8, -0.5],
    sunColor: 0xffc890,
    sunIntensity: 0.4,
    sky: 0x6a4a30,
    groundLight: 0x2a1a10,
    hemi: 0.5,
    skyline: false,
    clouds: 0.0,
    stars: 0.0,
    moon: 0,
    sea: 0.0,
    cloudColor: 0x3a2a1c,
    cloudShade: 0x1a120c,
    silhouette: 0x120c08,
    silhouetteLit: 0x2a1c12,
    window: 0xffc878,
    windowAmount: 0.0,
    sunDisc: 0.0,
    sunSize: 0.05,
    sunHalo: 0.0,
    envIntensity: 0.3,
    indoor: true,
  },
  interior_cold: {
    zenith: 0x0a1218,
    horizon: 0x16242c,
    ground: 0x080e12,
    fog: 0x101c22,
    fogDensity: 0.02,
    ambient: 0.8,
    exposure: 1.2,
    sunDir: [-0.3, 0.8, 0.5],
    sunColor: 0x9fe0f0,
    sunIntensity: 0.4,
    sky: 0x2a4a58,
    groundLight: 0x0c1a20,
    hemi: 0.5,
    skyline: false,
    clouds: 0.0,
    stars: 0.0,
    moon: 0,
    sea: 0.0,
    cloudColor: 0x1a2a32,
    cloudShade: 0x0a1218,
    silhouette: 0x080e12,
    silhouetteLit: 0x16242c,
    window: 0x5fe8ff,
    windowAmount: 0.0,
    sunDisc: 0.0,
    sunSize: 0.05,
    sunHalo: 0.0,
    envIntensity: 0.3,
    indoor: true,
  },
};

export const SKY_COMMON = `
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uGround;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform float uSunDisc;
uniform float uSunSize;
uniform float uSunHalo;
uniform float uMoon;
uniform float uClouds;
uniform vec3 uCloudColor;
uniform vec3 uCloudShade;
uniform float uStars;
uniform float uTime;
uniform float uSeaDepth;
uniform float uSeaAmount;
uniform vec2 uCloudWind;
uniform vec2 uSeaWind;

float hash21(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float hash31(vec3 p) {
  vec3 q = fract(p * 0.1031);
  q += dot(q, q.zyx + 31.32);
  return fract((q.x + q.y) * q.z);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float sum = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    sum += amp * vnoise(p);
    p = p * 2.03 + vec2(17.3, 9.1);
    amp *= 0.5;
  }
  return sum / 0.9375;
}

vec3 skyGradient(vec3 dir) {
  float up = pow(clamp(dir.y, 0.0, 1.0), 0.45);
  vec3 high = mix(uHorizon, uZenith, up);
  vec3 low = mix(uHorizon, uGround, smoothstep(0.0, 0.45, -dir.y));
  return dir.y >= 0.0 ? high : low;
}

vec3 horizonGlow(vec3 dir) {
  vec2 s = uSunDir.xz;
  vec2 d = dir.xz;
  float sl = max(length(s), 0.0001);
  float dl = max(length(d), 0.0001);
  float az = max(dot(d / sl, s / sl), 0.0);
  float band = exp(-abs(dir.y) * 6.5);
  return uSunColor * (pow(az, 5.0) * band * uSunHalo * 0.5);
}

vec3 sunBody(vec3 dir) {
  float c = clamp(dot(dir, uSunDir), -1.0, 1.0);
  float ang = acos(c);
  float disc = 1.0 - smoothstep(uSunSize * 0.9, uSunSize * 1.1, ang);
  vec3 col = uSunColor * (disc * uSunDisc);
  if (uMoon > 0.5) {
    vec3 up = abs(uSunDir.y) > 0.99 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
    vec3 tx = normalize(cross(up, uSunDir));
    vec3 ty = cross(uSunDir, tx);
    vec2 m = vec2(dot(dir, tx), dot(dir, ty)) / max(uSunSize, 0.001);
    float mot = fbm(m * 2.4 + 5.0);
    col *= mix(1.0, 0.45 + 0.9 * mot, disc);
  }
  float halo = exp(-ang * 24.0) * 0.9 + exp(-ang * 5.5) * 0.16;
  return col + uSunColor * (halo * uSunHalo);
}

float starField(vec3 dir) {
  vec3 q = dir * 150.0;
  vec3 id = floor(q);
  vec3 f = fract(q) - 0.5;
  float h = hash31(id);
  float on = step(0.9925, h);
  float core = 1.0 - smoothstep(0.0, 0.34, length(f));
  float tw = 0.62 + 0.38 * sin(uTime * (1.2 + h * 5.0) + h * 60.0);
  return on * core * tw * (0.4 + 1.8 * fract(h * 91.7));
}

vec4 skyClouds(vec3 dir) {
  float y = max(dir.y, 0.0);
  vec2 p = dir.xz / (y + 0.16);
  vec2 q = p * 0.62 + uTime * uCloudWind;
  float n = fbm(q);
  float n2 = fbm(q + uSunDir.xz * 0.22 + vec2(0.13, 0.07));
  float lo = 1.0 - uClouds;
  float cover = smoothstep(lo, lo + 0.32, n);
  float lit = clamp(0.55 + (n - n2) * 2.6, 0.0, 1.0);
  vec3 c = mix(uCloudShade, uCloudColor, lit);
  float sunSide = pow(max(dot(dir, uSunDir), 0.0), 10.0);
  c += uSunColor * (sunSide * 0.4);
  float fade = smoothstep(0.015, 0.24, dir.y);
  return vec4(c, cover * fade);
}

vec3 cloudSea(vec3 dir, vec3 sky) {
  float depth = uSeaDepth / max(-dir.y, 0.012);
  vec2 q = dir.xz * depth * 0.0042 + uTime * uSeaWind;
  float n = fbm(q);
  float n2 = fbm(q + uSunDir.xz * 0.5 + vec2(0.2, 0.1));
  float cover = smoothstep(0.32, 0.62, n);
  float lit = clamp(0.5 + (n - n2) * 3.0, 0.0, 1.0);
  vec3 c = mix(uCloudShade, uCloudColor, lit);
  float haze = 1.0 - exp(-depth * 0.0011);
  c = mix(c, uHorizon, clamp(haze, 0.0, 1.0) * 0.9);
  float mask = smoothstep(0.0, 0.05, -dir.y) * uSeaAmount;
  return mix(sky, c, cover * mask);
}
`;

export const SKY_DOME_VERTEX = `
precision highp float;

varying vec3 vDir;

void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position.z = gl_Position.w;
}
`;

export const SKY_DOME_FRAGMENT = `
precision highp float;
${SKY_COMMON}
varying vec3 vDir;

void main() {
  vec3 dir = normalize(vDir);
  vec3 col = skyGradient(dir);
  col += horizonGlow(dir);
  if (uStars > 0.001 && dir.y > 0.0) {
    col += vec3(0.95, 0.97, 1.0) * (starField(dir) * uStars * smoothstep(0.02, 0.3, dir.y));
  }
  col += sunBody(dir);
  if (uClouds > 0.001 && dir.y > 0.0) {
    vec4 cl = skyClouds(dir);
    col = mix(col, cl.rgb, cl.a);
  }
  if (uSeaAmount > 0.001 && dir.y < 0.0) {
    col = cloudSea(dir, col);
  }
  gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
}
`;

export const SKYLINE_VERTEX = `
precision highp float;

attribute vec3 aData;

varying vec3 vDir;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec2 vUv;
varying vec3 vData;

void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  vDir = wp.xyz - cameraPosition;
  vNormal = normalize(mat3(modelMatrix) * normal);
  vUv = uv;
  vData = aData;
  gl_Position = projectionMatrix * viewMatrix * wp;
  gl_Position.z = gl_Position.w;
}
`;

export const SKYLINE_FRAGMENT = `
precision highp float;
${SKY_COMMON}
uniform vec3 uSilhouette;
uniform vec3 uSilhouetteLit;
uniform vec3 uWindowColor;
uniform float uWindowAmount;
uniform float uSeaY;

varying vec3 vDir;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec2 vUv;
varying vec3 vData;

void main() {
  vec3 dir = normalize(vDir);
  vec3 n = normalize(vNormal);
  vec2 g = vUv / vec2(5.0, 6.0);
  vec2 fw = clamp(fwidth(g), vec2(0.002), vec2(0.5));
  float seed = vData.x;
  float kind = vData.y;
  float sunFace = max(dot(n, uSunDir), 0.0);
  vec3 col = mix(uSilhouette, uSilhouetteLit, sunFace * 0.8);
  float vertical = 1.0 - step(0.6, abs(n.y));
  if (kind < 0.5) {
    vec2 cell = floor(g);
    vec2 f = fract(g);
    float h = hash21(cell + seed * 37.0);
    float h2 = hash21(cell * 1.7 + seed * 11.0 + 3.1);
    float wx = smoothstep(0.2 - fw.x, 0.2 + fw.x, f.x) * (1.0 - smoothstep(0.8 - fw.x, 0.8 + fw.x, f.x));
    float wy = smoothstep(0.22 - fw.y, 0.22 + fw.y, f.y) * (1.0 - smoothstep(0.78 - fw.y, 0.78 + fw.y, f.y));
    float lit = step(1.0 - uWindowAmount, h);
    float flick = 0.78 + 0.22 * sin(uTime * (0.4 + h2 * 1.8) + h2 * 40.0);
    col += uWindowColor * (wx * wy * lit * vertical * flick * (0.5 + 1.5 * h2));
  } else if (kind > 1.5) {
    float blink = 0.5 + 0.5 * sin(uTime * (1.1 + seed * 2.0) + seed * 50.0);
    vec3 lamp = mix(uWindowColor, vec3(1.0, 0.22, 0.12), step(0.55, fract(seed * 7.31)));
    col = lamp * (0.7 + 2.4 * blink);
  }
  vec3 sky = skyGradient(dir);
  if (uSeaAmount > 0.001 && dir.y < 0.0) {
    sky = cloudSea(dir, sky);
  }
  float base = 1.0 - smoothstep(uSeaY, uSeaY + 95.0, vWorld.y);
  col = mix(col, sky, base * (0.4 + 0.6 * uSeaAmount));
  col = mix(col, uHorizon, vData.z);
  gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
}
`;

const BAKE_VERTEX = `
precision highp float;

varying vec3 vDir;

void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const BAKE_FRAGMENT = `
precision highp float;

uniform vec3 uTop;
uniform vec3 uMid;
uniform vec3 uBot;

varying vec3 vDir;

void main() {
  vec3 d = normalize(vDir);
  vec3 c = d.y >= 0.0 ? mix(uMid, uTop, pow(clamp(d.y, 0.0, 1.0), 0.6)) : mix(uMid, uBot, smoothstep(0.0, 0.5, -d.y));
  gl_FragColor = vec4(c, 1.0);
}
`;

const _camPos = new THREE.Vector3();

const num = (v, fallback) => (Number.isFinite(Number(v)) ? Number(v) : fallback);

function makeSkyUniforms() {
  return {
    uZenith: { value: new THREE.Color(0x1d2a4d) },
    uHorizon: { value: new THREE.Color(0xe8833a) },
    uGround: { value: new THREE.Color(0x2b1a14) },
    uSunDir: { value: new THREE.Vector3(0.62, 0.2, -0.76).normalize() },
    uSunColor: { value: new THREE.Color(0xffa25e) },
    uSunDisc: { value: 5 },
    uSunSize: { value: 0.045 },
    uSunHalo: { value: 1 },
    uMoon: { value: 0 },
    uClouds: { value: 0.5 },
    uCloudColor: { value: new THREE.Color(0xffb07a) },
    uCloudShade: { value: new THREE.Color(0x5a3340) },
    uStars: { value: 0 },
    uTime: { value: 0 },
    uSeaDepth: { value: 90 },
    uSeaAmount: { value: 1 },
    uCloudWind: { value: new THREE.Vector2(0.011, 0.004) },
    uSeaWind: { value: new THREE.Vector2(0.0035, 0.0012) },
    uSilhouette: { value: new THREE.Color(0x1a1016) },
    uSilhouetteLit: { value: new THREE.Color(0x5e2f24) },
    uWindowColor: { value: new THREE.Color(0xffc46a) },
    uWindowAmount: { value: 0.45 },
    uSeaY: { value: -90 },
  };
}

function makeAccumulator() {
  const pos = [];
  const nor = [];
  const uv = [];
  const dat = [];
  return {
    add(g, seed, kind, haze) {
      const p = g.attributes.position.array;
      const n = g.attributes.normal.array;
      const t = g.attributes.uv.array;
      const count = g.attributes.position.count;
      for (let i = 0; i < count; i++) {
        pos.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
        nor.push(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]);
        uv.push(t[i * 2], t[i * 2 + 1]);
        dat.push(seed, kind, haze);
      }
      g.dispose();
    },
    build() {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
      geo.setAttribute('aData', new THREE.BufferAttribute(new Float32Array(dat), 3));
      geo.computeBoundingSphere();
      return geo;
    },
  };
}

function buildSkylineGeometry() {
  const rng = new RNG(20251);
  const acc = makeAccumulator();
  const baseY = -70;
  const count = 60;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU + rng.range(-0.02, 0.02);
    const far = i % 2 === 1;
    const radius = far ? rng.range(430, 500) : rng.range(310, 370);
    const haze = far ? rng.range(0.45, 0.62) : rng.range(0.16, 0.3);
    const seed = rng.next();
    const cx = Math.cos(a) * radius;
    const cz = Math.sin(a) * radius;
    const rot = -a;
    const type = rng.next();
    if (type < 0.4) {
      const w = rng.range(20, 42);
      const d = rng.range(20, 42);
      const h = rng.range(60, 150);
      acc.add(geom.xf(geom.box(w, h, d), { p: [cx, baseY + h / 2, cz], r: [0, rot, 0] }), seed, 0, haze);
      if (rng.chance(0.5)) {
        const h2 = rng.range(20, 50);
        acc.add(geom.xf(geom.box(w * 0.55, h2, d * 0.55), { p: [cx, baseY + h + h2 / 2, cz], r: [0, rot, 0] }), seed, 0, haze);
      }
    } else if (type < 0.65) {
      const w = rng.range(22, 36);
      const h = rng.range(70, 130);
      const sp = rng.range(25, 60);
      acc.add(geom.xf(geom.box(w, h, w), { p: [cx, baseY + h / 2, cz], r: [0, rot, 0] }), seed, 0, haze);
      acc.add(geom.xf(geom.cone(w * 0.62, sp, 6), { p: [cx, baseY + h + sp / 2, cz], r: [0, rot, 0] }), seed, 1, haze);
    } else if (type < 0.85) {
      const r = rng.range(4, 8);
      const h = rng.range(90, 170);
      acc.add(geom.xf(geom.cyl(r * 0.8, r, h, 8), { p: [cx, baseY + h / 2, cz], r: [0, rot, 0] }), seed, 1, haze);
      acc.add(geom.xf(geom.box(3.4, 3.4, 3.4), { p: [cx, baseY + h + 1.8, cz], r: [0, rot, 0] }), seed, 2, haze * 0.3);
    } else {
      const w = rng.range(50, 90);
      const d = rng.range(24, 40);
      const h = rng.range(35, 70);
      acc.add(geom.xf(geom.box(w, h, d), { p: [cx, baseY + h / 2, cz], r: [0, rot, 0] }), seed, 0, haze);
      acc.add(geom.xf(geom.box(6, 14, 6), { p: [cx, baseY + h + 7, cz], r: [0, rot, 0] }), seed, 1, haze);
    }
  }
  return acc.build();
}

function buildAirshipGeometry() {
  const acc = makeAccumulator();
  acc.add(geom.xf(geom.sphere(3.2, 14, 8), { s: [2.8, 1, 1] }), 0.3, 1, 0.05);
  acc.add(geom.xf(geom.box(6, 1.4, 1.8), { p: [0, -3.6, 0] }), 0.3, 1, 0.05);
  acc.add(geom.xf(geom.box(3.2, 3.0, 0.25), { p: [-7.4, 0.4, 0] }), 0.3, 1, 0.05);
  acc.add(geom.xf(geom.box(3.2, 0.25, 3.0), { p: [-7.4, 0, 0] }), 0.3, 1, 0.05);
  acc.add(geom.xf(geom.box(0.8, 0.8, 0.8), { p: [3.0, -3.6, 0] }), 0.2, 2, 0.0);
  acc.add(geom.xf(geom.box(0.8, 0.8, 0.8), { p: [-3.0, -3.6, 0] }), 0.8, 2, 0.0);
  return acc.build();
}

function setDirection(out, v, fallback) {
  if (Array.isArray(v) && v.length >= 3) out.set(num(v[0], 0), num(v[1], 0), num(v[2], 0));
  else if (v && typeof v === 'object' && 'x' in v) out.set(num(v.x, 0), num(v.y, 0), num(v.z, 0));
  else out.set(fallback[0], fallback[1], fallback[2]);
  if (out.lengthSq() < 1e-8) out.set(0, 1, 0);
  return out.normalize();
}

export class Sky {
  constructor(renderer, scene) {
    this.renderer = renderer || null;
    this.scene = scene || null;
    this.preset = 'sunset_amber';
    this.def = PRESET_DEFS.sunset_amber;
    this.env = {};
    this.time = 0;
    this.ambient = 1;
    this.exposure = 1;
    this.seaDepth = 90;
    this.followSun = true;
    this.sunDirection = new THREE.Vector3(0.62, 0.2, -0.76).normalize();
    this.uniforms = makeSkyUniforms();
    this.fog = new THREE.FogExp2(0x000000, 0.012);
    this.bg = new THREE.Color(0x000000);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 1);
    this.hemi.name = 'skyHemi';
    this.sunLight = new THREE.DirectionalLight(0xffffff, 1);
    this.sunLight.name = 'skySun';
    this.sunLight.castShadow = false;
    this.group = new THREE.Group();
    this.group.name = 'sky';
    this.airships = [];
    this._envTarget = null;

    const domeMat = new THREE.ShaderMaterial({
      name: 'SkyDome',
      uniforms: this.uniforms,
      vertexShader: SKY_DOME_VERTEX,
      fragmentShader: SKY_DOME_FRAGMENT,
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      fog: false,
      toneMapped: false,
    });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), domeMat);
    this.dome.name = 'skyDome';
    this.dome.renderOrder = -1000;
    this.dome.frustumCulled = false;

    const silhouetteMat = new THREE.ShaderMaterial({
      name: 'Skyline',
      uniforms: this.uniforms,
      vertexShader: SKYLINE_VERTEX,
      fragmentShader: SKYLINE_FRAGMENT,
      depthWrite: false,
      depthTest: false,
      fog: false,
      toneMapped: false,
    });
    this.skyline = new THREE.Mesh(buildSkylineGeometry(), silhouetteMat);
    this.skyline.name = 'skyline';
    this.skyline.renderOrder = -999;
    this.skyline.frustumCulled = false;

    const shipGeo = buildAirshipGeometry();
    const shipDefs = [
      { radius: 250, height: 120, speed: 0.016, phase: 0.6, scale: 3.2 },
      { radius: 330, height: 185, speed: -0.011, phase: 2.4, scale: 3.6 },
      { radius: 290, height: 70, speed: 0.021, phase: 4.4, scale: 2.8 },
    ];
    for (const def of shipDefs) {
      const m = new THREE.Mesh(shipGeo, silhouetteMat);
      m.name = 'airship';
      m.renderOrder = -998;
      m.frustumCulled = false;
      m.scale.setScalar(def.scale);
      m.userData.radius = def.radius;
      m.userData.height = def.height;
      m.userData.speed = def.speed;
      m.userData.phase = def.phase;
      this.airships.push(m);
      this.group.add(m);
    }
    this.group.add(this.dome);
    this.group.add(this.skyline);

    if (this.scene) {
      this.scene.fog = this.fog;
      this.scene.background = this.bg;
      this.scene.add(this.hemi);
      this.scene.add(this.sunLight);
      this.scene.add(this.sunLight.target);
      this.scene.add(this.group);
    }
    this.setEnvironment({ preset: this.preset });
  }

  setEnvironment(env) {
    const e = env && typeof env === 'object' ? env : {};
    const name = typeof e.preset === 'string' && e.preset ? e.preset : this.preset;
    let def = PRESET_DEFS[name];
    if (!def) {
      console.warn(`[sky] неизвестный пресет "${name}" — использую sunset_amber`);
      def = PRESET_DEFS.sunset_amber;
      this.preset = 'sunset_amber';
    } else {
      this.preset = name;
    }
    this.def = def;
    this.env = e;
    const u = this.uniforms;

    const ambient = Math.max(0, num(e.ambient, def.ambient));
    this.ambient = ambient;
    const exposure = Math.max(0.05, num(e.exposure, def.exposure));
    this.exposure = exposure;
    if (this.renderer) this.renderer.toneMappingExposure = exposure;

    this.fog.color.set(e.fogColor !== undefined ? e.fogColor : def.fog);
    this.fog.density = Math.max(0, num(e.fogDensity, def.fogDensity));
    this.bg.copy(this.fog.color);

    setDirection(this.sunDirection, e.sunDir, def.sunDir);
    u.uSunDir.value.copy(this.sunDirection);
    const sunColor = e.sunColor !== undefined ? e.sunColor : def.sunColor;
    this.sunLight.color.set(sunColor);
    this.sunLight.intensity = Math.max(0, num(e.sunIntensity, def.sunIntensity));
    this.sunLight.position.copy(this.sunDirection).multiplyScalar(90);
    this.sunLight.target.position.set(0, 0, 0);
    u.uSunColor.value.set(sunColor);

    this.hemi.color.set(e.skyColor !== undefined ? e.skyColor : def.sky);
    this.hemi.groundColor.set(e.groundColor !== undefined ? e.groundColor : def.groundLight);
    this.hemi.intensity = def.hemi * ambient;

    u.uZenith.value.set(e.zenithColor !== undefined ? e.zenithColor : def.zenith);
    u.uHorizon.value.set(e.horizonColor !== undefined ? e.horizonColor : def.horizon);
    u.uGround.value.set(e.groundColor !== undefined ? e.groundColor : def.ground);
    u.uSunDisc.value = def.sunDisc;
    u.uSunSize.value = def.sunSize;
    u.uSunHalo.value = def.sunHalo;
    u.uMoon.value = def.moon;
    u.uClouds.value = clamp01(num(e.clouds, def.clouds));
    u.uStars.value = clamp01(num(e.stars, def.stars));
    u.uCloudColor.value.set(def.cloudColor);
    u.uCloudShade.value.set(def.cloudShade);
    u.uSeaDepth.value = this.seaDepth;
    u.uSeaAmount.value = def.indoor ? 0 : def.sea;
    u.uSilhouette.value.set(def.silhouette);
    u.uSilhouetteLit.value.set(def.silhouetteLit);
    u.uWindowColor.value.set(def.window);
    u.uWindowAmount.value = def.windowAmount;

    const outdoor = !def.indoor;
    const skylineFlag = e.skyline !== undefined ? !!e.skyline : def.skyline;
    const showSkyline = skylineFlag && this.preset !== 'underground';
    this.dome.visible = outdoor;
    this.skyline.visible = showSkyline;
    for (let i = 0; i < this.airships.length; i++) this.airships[i].visible = showSkyline;
  }

  bakeEnvironment() {
    if (!this.renderer || !this.scene) {
      console.warn('[sky] bakeEnvironment: нет renderer или сцены');
      return false;
    }
    const def = this.def;
    const u = this.uniforms;
    const bakeScene = new THREE.Scene();
    const domeGeo = new THREE.SphereGeometry(20, 24, 12);
    const domeMat = new THREE.ShaderMaterial({
      name: 'SkyBake',
      uniforms: {
        uTop: { value: u.uZenith.value.clone() },
        uMid: { value: u.uHorizon.value.clone() },
        uBot: { value: u.uGround.value.clone() },
      },
      vertexShader: BAKE_VERTEX,
      fragmentShader: BAKE_FRAGMENT,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    });
    bakeScene.add(new THREE.Mesh(domeGeo, domeMat));
    const dir = this.sunDirection;
    const panels = [
      { p: [dir.x * 8, dir.y * 8, dir.z * 8], w: 5, h: 5, c: u.uSunColor.value, k: 3.2 },
      { p: [-dir.x * 8, -dir.y * 4 + 1.5, -dir.z * 8], w: 6, h: 3, c: new THREE.Color(0x5fe8ff), k: 0.9 },
      { p: [8, 0.6, 3], w: 2, h: 1.4, c: new THREE.Color(0xffc878), k: 2.2 },
      { p: [-6, 0.8, -7], w: 2, h: 1.4, c: new THREE.Color(0xffa030), k: 2.0 },
    ];
    const geos = [domeGeo];
    const mats = [domeMat];
    for (const pn of panels) {
      const g = new THREE.PlaneGeometry(pn.w, pn.h);
      const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(pn.c.r * pn.k, pn.c.g * pn.k, pn.c.b * pn.k), side: THREE.DoubleSide, fog: false, toneMapped: false });
      const mesh = new THREE.Mesh(g, m);
      mesh.position.set(pn.p[0], pn.p[1], pn.p[2]);
      mesh.lookAt(0, 0, 0);
      bakeScene.add(mesh);
      geos.push(g);
      mats.push(m);
    }
    let target = null;
    let pmrem = null;
    try {
      pmrem = new THREE.PMREMGenerator(this.renderer);
      target = pmrem.fromScene(bakeScene, 0.03, 0.1, 100);
    } catch (err) {
      console.error('[sky] не удалось запечь окружение:', err);
    }
    for (const g of geos) g.dispose();
    for (const m of mats) m.dispose();
    if (pmrem) pmrem.dispose();
    if (!target) return false;
    if (this._envTarget) this._envTarget.dispose();
    this._envTarget = target;
    this.scene.environment = target.texture;
    this.scene.environmentIntensity = this.ambient * def.envIntensity;
    return true;
  }

  update(dt, camera) {
    const step = num(dt, 0);
    this.time += step > 0 ? step : 0;
    this.uniforms.uTime.value = this.time;
    if (camera) {
      camera.getWorldPosition(_camPos);
      this.group.position.copy(_camPos);
      this.uniforms.uSeaY.value = _camPos.y - this.seaDepth;
      if (this.followSun) {
        this.sunLight.target.position.copy(_camPos);
        this.sunLight.position.copy(_camPos).addScaledVector(this.sunDirection, 90);
      }
    }
    for (let i = 0; i < this.airships.length; i++) {
      const ship = this.airships[i];
      if (!ship.visible) continue;
      const ud = ship.userData;
      const a = ud.phase + ud.speed * this.time;
      ship.position.set(Math.cos(a) * ud.radius, ud.height + Math.sin(this.time * 0.21 + ud.phase) * 3, Math.sin(a) * ud.radius);
      const tangent = Math.atan2(-Math.cos(a), -Math.sin(a));
      ship.rotation.y = ud.speed >= 0 ? tangent : tangent + Math.PI;
    }
  }

  dispose() {
    if (this.scene) {
      this.scene.remove(this.group);
      this.scene.remove(this.hemi);
      this.scene.remove(this.sunLight);
      this.scene.remove(this.sunLight.target);
      if (this.scene.environment && this._envTarget && this.scene.environment === this._envTarget.texture) this.scene.environment = null;
    }
    if (this._envTarget) {
      this._envTarget.dispose();
      this._envTarget = null;
    }
    this.dome.geometry.dispose();
    this.dome.material.dispose();
    this.skyline.geometry.dispose();
    this.skyline.material.dispose();
    if (this.airships.length) this.airships[0].geometry.dispose();
    this.airships.length = 0;
  }
}
