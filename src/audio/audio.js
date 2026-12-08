import { RECIPES, LOOPS } from './sfx.js';
import { damp } from '../core/mathutil.js';

export class AudioSys {
  constructor() {
    this.ctx = null;
    this.ready = false;
    this.vol = { master: 0.8, sfx: 0.9, music: 0.6 };
    this.lis = { x: 0, y: 0, z: 0, rx: 1, rz: 0 };
    this.voices = 0;
    this.warned = new Set();
    this.loops = [];
    this.amb = [];
  }

  async unlock() {
    if (!this.ctx) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
      } catch {
        return;
      }
      const c = this.ctx;
      this.master = c.createGain();
      this.comp = c.createDynamicsCompressor();
      this.sfxBus = c.createGain();
      this.musicBus = c.createGain();
      this.sfxBus.connect(this.comp);
      this.musicBus.connect(this.comp);
      this.comp.connect(this.master);
      this.master.connect(c.destination);
      const len = Math.floor((c.sampleRate || 44100) * 2);
      this.noise = c.createBuffer(1, len, c.sampleRate || 44100);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        /* контекст останется приостановленным до следующего жеста */
      }
    }
    this.ready = true;
  }

  setVolumes(v) {
    Object.assign(this.vol, v);
    this.applyVolumes();
  }

  applyVolumes() {
    if (!this.ctx) return;
    this.master.gain.value = this.vol.master;
    this.sfxBus.gain.value = this.vol.sfx;
    this.musicBus.gain.value = this.vol.music;
  }

  setListener(pos, fwd, right) {
    const l = this.lis;
    l.x = pos.x;
    l.y = pos.y;
    l.z = pos.z;
    if (right) {
      l.rx = right.x;
      l.rz = right.z;
    }
  }

  _spatial(pos, max = 32) {
    const l = this.lis;
    const dx = pos.x - l.x;
    const dy = (pos.y || 0) - l.y;
    const dz = pos.z - l.z;
    const d = Math.hypot(dx, dy, dz);
    if (d > max) return null;
    const v = Math.pow(1 - d / max, 1.6);
    const pan = d > 0.3 ? Math.max(-0.85, Math.min(0.85, (dx * l.rx + dz * l.rz) / d)) : 0;
    return { vol: v, pan };
  }

  play(name, o = {}) {
    const r = RECIPES[name];
    if (!r) {
      if (!this.warned.has(name)) {
        this.warned.add(name);
        console.warn(`[audio] неизвестный звук "${name}"`);
      }
      return;
    }
    if (!this.ctx || this.voices >= 24) return;
    let vol = o.volume ?? 1;
    let pan = 0;
    if (o.pos) {
      const s = this._spatial(o.pos);
      if (!s) return;
      vol *= s.vol;
      pan = s.pan;
    }
    if (vol < 0.01) return;
    const c = this.ctx;
    const g = c.createGain();
    g.gain.value = vol;
    let p = null;
    if (c.createStereoPanner) {
      p = c.createStereoPanner();
      p.pan.value = pan;
      g.connect(p);
      p.connect(this.sfxBus);
    } else g.connect(this.sfxBus);
    const t = c.currentTime + 0.005;
    for (const part of r) this._part(part, g, t, o.pitch || 1);
    this.voices++;
    setTimeout(() => {
      this.voices--;
      try {
        g.disconnect();
        if (p) p.disconnect();
      } catch {
        /* уже отключён */
      }
    }, (r.dur + 0.3) * 1000);
  }

  _part(p, dest, t, pitch = 1) {
    const c = this.ctx;
    const type = p[0];
    const a = p[1];
    const st = t + (p[2] || 0);
    const gain = p[3] ?? 1;
    const d = Math.max(0.02, a.d || 0.1);
    const g = c.createGain();
    g.connect(dest);
    if (type === 'tone') {
      const o = c.createOscillator();
      o.type = a.w || 'sine';
      o.frequency.setValueAtTime(Math.max(20, a.f * pitch), st);
      if (a.f2 && a.f2 !== a.f) o.frequency.exponentialRampToValueAtTime(Math.max(20, a.f2 * pitch), st + d);
      g.gain.setValueAtTime(0.0001, st);
      g.gain.linearRampToValueAtTime(a.v * gain, st + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, st + d);
      o.connect(g);
      o.start(st);
      o.stop(st + d + 0.03);
    } else if (type === 'noise') {
      const s = c.createBufferSource();
      s.buffer = this.noise;
      s.loop = true;
      const f = c.createBiquadFilter();
      f.type = a.type || 'lowpass';
      f.Q.value = a.q || 1;
      f.frequency.setValueAtTime(a.f * pitch, st);
      if (a.f2 && a.f2 !== a.f) f.frequency.exponentialRampToValueAtTime(a.f2 * pitch, st + d);
      g.gain.setValueAtTime(0.0001, st);
      g.gain.linearRampToValueAtTime(a.v * gain, st + (a.a || 0.005));
      g.gain.exponentialRampToValueAtTime(0.0001, st + d);
      s.connect(f);
      f.connect(g);
      s.start(st, Math.random() * 1.5);
      s.stop(st + d + 0.03);
    } else {
      const car = c.createOscillator();
      const mod = c.createOscillator();
      const mg = c.createGain();
      car.frequency.value = a.f * pitch;
      mod.frequency.value = a.f * a.ratio * pitch;
      mg.gain.setValueAtTime(a.idx, st);
      mg.gain.exponentialRampToValueAtTime(1, st + d);
      mod.connect(mg);
      mg.connect(car.frequency);
      g.gain.setValueAtTime(0.0001, st);
      g.gain.linearRampToValueAtTime(a.v * gain, st + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, st + d);
      car.connect(g);
      car.start(st);
      mod.start(st);
      car.stop(st + d + 0.03);
      mod.stop(st + d + 0.03);
    }
  }

  loop(name, o = {}) {
    const h = { name, pos: o.pos || null, vol: o.volume ?? 1, cur: 0, nodes: [], stopped: false, gain: null, pan: null };
    const dead = { setVolume() {}, setPos() {}, stop() {} };
    if (!this.ctx) return dead;
    const def = LOOPS[name];
    if (!def) {
      if (!this.warned.has(name)) {
        this.warned.add(name);
        console.warn(`[audio] неизвестный цикл "${name}"`);
      }
      return dead;
    }
    const c = this.ctx;
    h.gain = c.createGain();
    h.gain.gain.value = 0;
    if (c.createStereoPanner) {
      h.pan = c.createStereoPanner();
      h.gain.connect(h.pan);
      h.pan.connect(this.sfxBus);
    } else h.gain.connect(this.sfxBus);
    const mk = (node) => {
      h.nodes.push(node);
      return node;
    };
    if (def.noise) {
      const n = def.noise;
      const s = mk(c.createBufferSource());
      s.buffer = this.noise;
      s.loop = true;
      const f = mk(c.createBiquadFilter());
      f.type = n.type;
      f.frequency.value = n.f;
      f.Q.value = n.q;
      const g = mk(c.createGain());
      g.gain.value = n.v;
      s.connect(f);
      f.connect(g);
      g.connect(h.gain);
      s.start(0, Math.random());
      if (n.lfo) {
        const l = mk(c.createOscillator());
        l.frequency.value = n.lfo;
        const lg = mk(c.createGain());
        lg.gain.value = n.depth;
        l.connect(lg);
        lg.connect(f.frequency);
        l.start();
      }
    }
    if (def.tone) {
      const n = def.tone;
      const o2 = mk(c.createOscillator());
      o2.type = n.w || 'sine';
      o2.frequency.value = n.f;
      const g = mk(c.createGain());
      g.gain.value = n.v;
      o2.connect(g);
      g.connect(h.gain);
      o2.start();
      if (n.lfo) {
        const l = mk(c.createOscillator());
        l.frequency.value = n.lfo;
        const lg = mk(c.createGain());
        lg.gain.value = n.depth;
        l.connect(lg);
        lg.connect(o2.frequency);
        l.start();
      }
    }
    this.loops.push(h);
    return {
      setVolume: (v) => {
        h.vol = v;
      },
      setPos: (p) => {
        h.pos = p;
      },
      stop: (fade = 0.3) => {
        if (h.stopped) return;
        h.stopped = true;
        const i = this.loops.indexOf(h);
        if (i >= 0) this.loops.splice(i, 1);
        try {
          h.gain.gain.linearRampToValueAtTime(0.0001, c.currentTime + fade);
        } catch {
          /* контекст закрыт */
        }
        setTimeout(() => {
          for (const n of h.nodes) {
            try {
              if (n.stop) n.stop();
              n.disconnect();
            } catch {
              /* уже остановлен */
            }
          }
          try {
            h.gain.disconnect();
            if (h.pan) h.pan.disconnect();
          } catch {
            /* уже отключён */
          }
        }, fade * 1000 + 80);
      },
    };
  }

  setAmbience(names) {
    const key = (names || []).join(',');
    if (key === this._ambKey) return;
    this._ambKey = key;
    for (const h of this.amb) h.stop(1.5);
    this.amb = (names || []).map((n) => this.loop(n, { volume: 0.9 }));
  }

  update(dt) {
    if (!this.ctx) return;
    for (const h of this.loops) {
      let target = h.vol;
      let pan = 0;
      if (h.pos) {
        const s = this._spatial(h.pos, 34);
        target *= s ? s.vol : 0;
        pan = s ? s.pan : 0;
      }
      h.cur = damp(h.cur, target, 5, dt);
      h.gain.gain.value = h.cur;
      if (h.pan) h.pan.pan.value = pan;
    }
  }
}
