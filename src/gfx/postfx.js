
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, clamp01 } from '../core/mathutil.js';

export const FINAL_VERTEX = `
precision highp float;

varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const FINAL_FRAGMENT = `
precision highp float;

uniform sampler2D tDiffuse;
uniform float uDamage;
uniform float uLowHealth;
uniform float uFade;
uniform vec3 uFlash;
uniform float uTimeWarp;
uniform float uSaturation;
uniform float uTime;
uniform float uVignette;
uniform float uGrain;
uniform float uChroma;
uniform float uAspect;

varying vec2 vUv;

float hash21(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

void main() {
  vec2 c = vUv - 0.5;
  vec2 ca = vec2(c.x * uAspect, c.y);
  float r = length(ca);
  float r2 = r * r;
  vec2 dirUv = c / max(length(c), 0.0001);
  float warp = sin(r * 24.0 - uTime * 5.0) * 0.0055 * uTimeWarp * (0.3 + r);
  vec2 uv = vUv + dirUv * warp;
  float amt = uChroma * (0.5 + 2.4 * r2) + uTimeWarp * 0.011;
  vec2 off = c * amt;
  vec3 col;
  col.r = texture2D(tDiffuse, uv + off).r;
  col.g = texture2D(tDiffuse, uv).g;
  col.b = texture2D(tDiffuse, uv - off).b;
  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
  vec3 warm = vec3(1.07, 0.99, 0.87);
  vec3 cool = vec3(0.89, 0.98, 1.09);
  col *= mix(cool, warm, smoothstep(0.03, 0.7, luma));
  float l1 = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(l1), col, uSaturation);
  float lh = clamp(uLowHealth, 0.0, 1.0);
  float pulse = 0.5 + 0.5 * sin(uTime * 5.2);
  float l2 = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(col, vec3(l2) * vec3(1.04, 0.93, 0.9), lh * 0.75);
  float edge = smoothstep(0.28, 0.95, r);
  col = mix(col, vec3(0.26, 0.012, 0.01) * (0.55 + 0.75 * pulse), edge * lh * (0.3 + 0.32 * pulse));
  float dmg = clamp(uDamage, 0.0, 1.0);
  col = mix(col, vec3(0.5, 0.02, 0.01), smoothstep(0.16, 0.88, r) * dmg * 0.85);
  col += vec3(0.22, 0.0, 0.0) * (dmg * 0.22);
  col += uFlash;
  float vig = smoothstep(0.38, 1.08, r);
  col *= 1.0 - vig * uVignette * 0.8;
  vec2 gp = vec2(vUv.x * uAspect, vUv.y) * 720.0;
  float gn = hash21(gp + fract(uTime * 7.31) * 113.0);
  col += (gn - 0.5) * uGrain * (0.03 + 0.05 * (1.0 - clamp(l2, 0.0, 1.0)));
  col = mix(col, vec3(0.0), clamp(uFade, 0.0, 1.0));
  gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
}
`;

export const FINAL_UNIFORM_NAMES = [
  'tDiffuse',
  'uDamage',
  'uLowHealth',
  'uFade',
  'uFlash',
  'uTimeWarp',
  'uSaturation',
  'uTime',
  'uVignette',
  'uGrain',
  'uChroma',
  'uAspect',
];

function makeFinalUniforms() {
  return {
    tDiffuse: { value: null },
    uDamage: { value: 0 },
    uLowHealth: { value: 0 },
    uFade: { value: 0 },
    uFlash: { value: new THREE.Vector3(0, 0, 0) },
    uTimeWarp: { value: 0 },
    uSaturation: { value: 1 },
    uTime: { value: 0 },
    uVignette: { value: 0.55 },
    uGrain: { value: 0.5 },
    uChroma: { value: 0.0035 },
    uAspect: { value: 1 },
  };
}

export const FINAL_SHADER = {
  name: 'BrassFinal',
  uniforms: makeFinalUniforms(),
  vertexShader: FINAL_VERTEX,
  fragmentShader: FINAL_FRAGMENT,
};

const QUALITY_DEFAULTS = {
  bloom: true,
  bloomStrength: 0.7,
  bloomRadius: 0.45,
  bloomThreshold: 0.9,
  grain: 0.5,
  vignette: 0.55,
  chroma: 0.0035,
  aa: false,
};

const _size = new THREE.Vector2();
const _col = new THREE.Color();

const num = (v, fallback) => (Number.isFinite(Number(v)) ? Number(v) : fallback);

export class PostFX {
  constructor(renderer, scene, camera) {
    this.renderer = renderer || null;
    this.scene = scene || null;
    this.camera = camera || null;
    this.uniforms = makeFinalUniforms();
    this.quality = { ...QUALITY_DEFAULTS };
    this.width = 1;
    this.height = 1;
    this.time = 0;
    this.hdr = false;
    this.enabled = false;
    this.composer = null;
    this.renderPass = null;
    this.bloomPass = null;
    this.finalPass = null;
    this.outputPass = null;
    this._samples = 0;
    if (!this.renderer) {
      console.warn('[postfx] renderer не передан — постобработка отключена');
      return;
    }
    try {
      this._build();
      this.enabled = true;
      this._applyQuality();
    } catch (e) {
      console.error('[postfx] не удалось собрать цепочку пассов:', e);
    }
  }

  _build() {
    const r = this.renderer;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    const gl = typeof r.getContext === 'function' ? r.getContext() : null;
    const hasFloat = !!(gl && typeof gl.getExtension === 'function' && (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')));
    this.hdr = hasFloat;
    if (!hasFloat) console.warn('[postfx] нет EXT_color_buffer_float — буферы UnsignedByte, bloom отключён');
    const type = hasFloat ? THREE.HalfFloatType : THREE.UnsignedByteType;
    const pr = r.getPixelRatio();
    if (typeof r.getSize === 'function') {
      r.getSize(_size);
      this.width = Math.max(1, _size.x);
      this.height = Math.max(1, _size.y);
    }
    this._samples = this.quality.aa ? 4 : 0;
    const target = this._makeTarget(type, this._samples);
    this.composer = new EffectComposer(r, target);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, Math.round((this.width * pr) / 2)), Math.max(1, Math.round((this.height * pr) / 2))),
      this.quality.bloomStrength,
      this.quality.bloomRadius,
      this.quality.bloomThreshold,
    );
    this.finalPass = new ShaderPass(
      new THREE.ShaderMaterial({
        name: 'BrassFinal',
        uniforms: this.uniforms,
        vertexShader: FINAL_VERTEX,
        fragmentShader: FINAL_FRAGMENT,
        depthTest: false,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      }),
    );
    this.outputPass = new OutputPass();
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.finalPass);
    this.composer.addPass(this.outputPass);
    this.setSize(this.width, this.height);
  }

  _makeTarget(type, samples) {
    const pr = this.renderer.getPixelRatio();
    const w = Math.max(1, Math.round(this.width * pr));
    const h = Math.max(1, Math.round(this.height * pr));
    const t = new THREE.WebGLRenderTarget(w, h, {
      type,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: true,
      stencilBuffer: false,
      samples,
    });
    t.texture.name = 'PostFX.rt';
    return t;
  }

  _rebuildTargets(samples) {
    const type = this.hdr ? THREE.HalfFloatType : THREE.UnsignedByteType;
    this._samples = samples;
    const target = this._makeTarget(type, samples);
    this.composer.reset(target);
    this.composer.setSize(this.width, this.height);
  }

  _applyQuality() {
    const q = this.quality;
    const u = this.uniforms;
    u.uGrain.value = clamp(num(q.grain, 0.5), 0, 2);
    u.uVignette.value = clamp(num(q.vignette, 0.55), 0, 1.5);
    u.uChroma.value = clamp(num(q.chroma, 0.0035), 0, 0.05);
    if (!this.enabled) return;
    this.bloomPass.enabled = !!q.bloom && this.hdr;
    this.bloomPass.strength = Math.max(0, num(q.bloomStrength, 0.7));
    this.bloomPass.radius = clamp(num(q.bloomRadius, 0.45), 0, 1);
    this.bloomPass.threshold = Math.max(0, num(q.bloomThreshold, 0.9));
    const samples = q.aa ? 4 : 0;
    if (samples !== this._samples) this._rebuildTargets(samples);
  }

  setSize(w, h) {
    this.width = Math.max(1, num(w, 1));
    this.height = Math.max(1, num(h, 1));
    this.uniforms.uAspect.value = this.width / this.height;
    if (!this.enabled) return;
    const pr = this.renderer.getPixelRatio();
    if (this.composer._pixelRatio !== pr) this.composer.setPixelRatio(pr);
    this.composer.setSize(this.width, this.height);
  }

  setQuality(q) {
    if (!q || typeof q !== 'object') return;
    const cur = this.quality;
    if (q.bloom !== undefined) cur.bloom = !!q.bloom;
    if (q.bloomStrength !== undefined) cur.bloomStrength = num(q.bloomStrength, cur.bloomStrength);
    if (q.bloomRadius !== undefined) cur.bloomRadius = num(q.bloomRadius, cur.bloomRadius);
    if (q.bloomThreshold !== undefined) cur.bloomThreshold = num(q.bloomThreshold, cur.bloomThreshold);
    if (q.grain !== undefined) cur.grain = num(q.grain, cur.grain);
    if (q.vignette !== undefined) cur.vignette = num(q.vignette, cur.vignette);
    if (q.chroma !== undefined) cur.chroma = num(q.chroma, cur.chroma);
    if (q.aa !== undefined) cur.aa = !!q.aa;
    this._applyQuality();
  }

  setScene(scene, camera) {
    this.scene = scene || null;
    this.camera = camera || null;
    if (this.renderPass) {
      this.renderPass.scene = this.scene;
      this.renderPass.camera = this.camera;
    }
  }

  render(dt) {
    if (!this.enabled) return;
    const step = num(dt, 0);
    this.time += step > 0 ? step : 0;
    this.uniforms.uTime.value = this.time;
    this.composer.render(step);
  }

  setDamage(v) {
    this.uniforms.uDamage.value = clamp01(num(v, 0));
  }

  setLowHealth(v) {
    this.uniforms.uLowHealth.value = clamp01(num(v, 0));
  }

  setFade(v) {
    this.uniforms.uFade.value = clamp01(num(v, 0));
  }

  setFlash(colorHex, v) {
    const k = clamp01(num(v, 0));
    _col.set(colorHex);
    this.uniforms.uFlash.value.set(_col.r * k, _col.g * k, _col.b * k);
  }

  setTimeWarp(v) {
    this.uniforms.uTimeWarp.value = clamp01(num(v, 0));
  }

  setSaturation(v) {
    this.uniforms.uSaturation.value = clamp(num(v, 1), 0, 2);
  }

  dispose() {
    if (this.composer) {
      const passes = [this.renderPass, this.bloomPass, this.finalPass, this.outputPass];
      for (const p of passes) {
        if (p && typeof p.dispose === 'function') p.dispose();
      }
      this.composer.dispose();
    }
    this.composer = null;
    this.renderPass = null;
    this.bloomPass = null;
    this.finalPass = null;
    this.outputPass = null;
    this.enabled = false;
  }
}
