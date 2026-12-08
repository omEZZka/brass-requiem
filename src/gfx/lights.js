
import * as THREE from 'three';
import { approach, clamp, clamp01, noise1 } from '../core/mathutil.js';

const MAX_LIGHTS = 16;
const HYSTERESIS = 1.3;
const FADE_RATE = 6;
const EPS = 0.02;

const num = (v, fallback) => (Number.isFinite(Number(v)) ? Number(v) : fallback);

export class LightPool {
  constructor(scene, count = 6) {
    this.scene = scene || null;
    this.sources = [];
    this.lights = [];
    this.slots = [];
    this.count = 0;
    this.time = 0;
    this._seed = 1;
    this._bestIdx = new Int32Array(1);
    this._bestScore = new Float32Array(1);
    this.setCount(count);
  }

  get activeCount() {
    let n = 0;
    for (let i = 0; i < this.slots.length; i++) if (this.slots[i].src) n++;
    return n;
  }

  setCount(n) {
    let target = Math.floor(num(n, this.count));
    target = clamp(target, 0, MAX_LIGHTS);
    while (this.lights.length > target) {
      const sl = this.slots.pop();
      if (sl.src) sl.src.slot = -1;
      this.lights.pop();
      if (this.scene) this.scene.remove(sl.light);
      sl.light.dispose();
    }
    while (this.lights.length < target) {
      const light = new THREE.PointLight(0xffffff, 0, 10, 2);
      light.castShadow = false;
      light.name = `poolLight${this.lights.length}`;
      if (this.scene) this.scene.add(light);
      this.lights.push(light);
      this.slots.push({ index: this.slots.length, light, src: null, cur: 0, target: 0, base: 0 });
    }
    this.count = target;
    this._bestIdx = new Int32Array(Math.max(1, target));
    this._bestScore = new Float32Array(Math.max(1, target));
  }

  add(desc) {
    const s = {
      x: 0,
      y: 0,
      z: 0,
      color: new THREE.Color(0xffc878),
      intensity: 30,
      distance: 12,
      flicker: 0,
      enabled: true,
      priority: 1,
      seed: this._seed++,
      slot: -1,
      score: 0,
      selected: false,
      alive: true,
    };
    this._apply(s, desc);
    this.sources.push(s);
    const pool = this;
    return {
      set(d) {
        if (s.alive) pool._apply(s, d);
      },
      remove() {
        pool._remove(s);
      },
    };
  }

  clear() {
    for (let i = 0; i < this.sources.length; i++) {
      const s = this.sources[i];
      s.alive = false;
      s.slot = -1;
      s.selected = false;
      s.score = 0;
    }
    this.sources.length = 0;
    for (let i = 0; i < this.slots.length; i++) {
      const sl = this.slots[i];
      sl.src = null;
      sl.target = 0;
    }
  }

  update(dt, camPos) {
    const step = num(dt, 0);
    if (step > 0) this.time += step;
    const src = this.sources;
    const n = src.length;
    const cx = camPos ? num(camPos.x, 0) : 0;
    const cy = camPos ? num(camPos.y, 0) : 0;
    const cz = camPos ? num(camPos.z, 0) : 0;
    const slots = this.slots;
    const k = Math.min(this.count, n);
    const bestIdx = this._bestIdx;
    const bestScore = this._bestScore;

    for (let i = 0; i < n; i++) {
      const s = src[i];
      s.selected = false;
      if (!s.enabled || s.intensity <= 0) {
        s.score = 0;
        continue;
      }
      const dx = s.x - cx;
      const dy = s.y - cy;
      const dz = s.z - cz;
      const d2 = dx * dx + dy * dy + dz * dz;
      let score = (s.intensity * s.priority) / (d2 + 1);
      if (s.slot >= 0) score *= HYSTERESIS;
      s.score = score;
    }

    let filled = 0;
    for (let i = 0; i < n; i++) {
      const s = src[i];
      if (s.score <= 0) continue;
      if (filled < k) {
        let j = filled++;
        while (j > 0 && bestScore[j - 1] < s.score) {
          bestScore[j] = bestScore[j - 1];
          bestIdx[j] = bestIdx[j - 1];
          j--;
        }
        bestScore[j] = s.score;
        bestIdx[j] = i;
      } else if (s.score > bestScore[k - 1]) {
        let j = k - 1;
        while (j > 0 && bestScore[j - 1] < s.score) {
          bestScore[j] = bestScore[j - 1];
          bestIdx[j] = bestIdx[j - 1];
          j--;
        }
        bestScore[j] = s.score;
        bestIdx[j] = i;
      }
    }
    for (let i = 0; i < filled; i++) src[bestIdx[i]].selected = true;

    for (let i = 0; i < slots.length; i++) {
      const sl = slots[i];
      sl.target = sl.src && sl.src.selected ? 1 : 0;
    }

    for (let b = 0; b < filled; b++) {
      const s = src[bestIdx[b]];
      if (s.slot >= 0) continue;
      let pick = null;
      for (let i = 0; i < slots.length; i++) {
        const sl = slots[i];
        if (sl.src === null) {
          pick = sl;
          break;
        }
        if (!sl.src.selected && sl.cur <= EPS) {
          sl.src.slot = -1;
          sl.src = null;
          pick = sl;
          break;
        }
      }
      if (!pick) break;
      pick.src = s;
      s.slot = pick.index;
      pick.cur = 0;
      pick.target = 1;
      pick.base = s.intensity;
      pick.light.position.set(s.x, s.y, s.z);
      pick.light.color.copy(s.color);
      pick.light.distance = s.distance;
    }

    const delta = step * FADE_RATE;
    for (let i = 0; i < slots.length; i++) {
      const sl = slots[i];
      sl.cur = approach(sl.cur, sl.target, delta);
      const s = sl.src;
      if (s) {
        sl.light.position.set(s.x, s.y, s.z);
        sl.light.color.copy(s.color);
        sl.light.distance = s.distance;
        sl.base = s.intensity;
        let f = 1;
        if (s.flicker > 0) {
          const a = noise1(this.time * 7.3 + s.seed * 3.1, s.seed);
          const b = noise1(this.time * 19.7 + s.seed * 7.7, s.seed + 5);
          f = 1 - s.flicker * (0.38 * a + 0.22 * b);
        }
        sl.light.intensity = sl.base * sl.cur * f;
      } else {
        sl.light.intensity = sl.base * sl.cur;
      }
    }
  }

  dispose() {
    this.clear();
    this.setCount(0);
  }

  _apply(s, d) {
    if (!d || typeof d !== 'object') return;
    if (d.x !== undefined) s.x = num(d.x, s.x);
    if (d.y !== undefined) s.y = num(d.y, s.y);
    if (d.z !== undefined) s.z = num(d.z, s.z);
    if (d.color !== undefined) s.color.set(d.color);
    if (d.intensity !== undefined) s.intensity = Math.max(0, num(d.intensity, s.intensity));
    if (d.distance !== undefined) s.distance = Math.max(0, num(d.distance, s.distance));
    if (d.flicker !== undefined) s.flicker = clamp01(num(d.flicker, s.flicker));
    if (d.enabled !== undefined) s.enabled = !!d.enabled;
    if (d.priority !== undefined) s.priority = Math.max(0, num(d.priority, s.priority));
  }

  _remove(s) {
    if (!s.alive) return;
    s.alive = false;
    s.selected = false;
    s.score = 0;
    if (s.slot >= 0) {
      const sl = this.slots[s.slot];
      if (sl && sl.src === s) {
        sl.src = null;
        sl.target = 0;
      }
      s.slot = -1;
    }
    const i = this.sources.indexOf(s);
    if (i >= 0) {
      const last = this.sources.pop();
      if (i < this.sources.length) this.sources[i] = last;
    }
  }
}
