const MIN = [0, 2, 3, 5, 7, 8, 10];
const MAJ = [0, 2, 4, 5, 7, 9, 11];
const PROG = [0, 5, 2, 6];
const MOODS = {
  menu: { bpm: 60, pad: 0.5, bell: 0.4, tick: 0.35, bass: 0.15, drums: 0 },
  explore: { bpm: 72, pad: 0.4, bell: 0.3, tick: 0.3, bass: 0.2, drums: 0 },
  calm: { bpm: 64, pad: 0.45, bell: 0.35, tick: 0.2, bass: 0.1, drums: 0 },
  tension: { bpm: 84, pad: 0.5, bell: 0.08, tick: 0.5, bass: 0.4, drums: 0.15, dark: true },
  combat: { bpm: 132, pad: 0.3, bell: 0, tick: 0.2, bass: 0.6, drums: 0.8, dark: true },
  boss: { bpm: 148, pad: 0.35, bell: 0.05, tick: 0.2, bass: 0.7, drums: 1, dark: true },
  sorrow: { bpm: 54, pad: 0.55, bell: 0.25, tick: 0.15, bass: 0.15, drums: 0 },
  triumph: { bpm: 76, pad: 0.5, bell: 0.5, tick: 0.2, bass: 0.3, drums: 0.2, major: true },
  silence: { bpm: 60, pad: 0, bell: 0, tick: 0, bass: 0, drums: 0 },
};
const STING = { objective: [587, 880, 1175], reveal: [392, 466, 587, 784], death: [220, 207, 174, 147], victory: [587, 740, 880, 1175] };

export class Music {
  constructor(audioSys) {
    this.a = audioSys;
    this.mood = 'silence';
    this.cfg = MOODS.silence;
    this.step = 0;
    this.next = 0;
    this.gain = null;
  }

  setMood(m) {
    if (!MOODS[m] || m === this.mood) return;
    const a = this.a;
    this.mood = m;
    this.cfg = MOODS[m];
    if (!a.ctx) return;
    const c = a.ctx;
    const now = c.currentTime;
    if (this.gain) {
      const g = this.gain;
      try {
        g.gain.cancelScheduledValues(now);
        g.gain.setValueAtTime(g.gain.value, now);
        g.gain.linearRampToValueAtTime(0.0001, now + 1.8);
      } catch {
        /* контекст закрыт */
      }
      setTimeout(() => {
        try {
          g.disconnect();
        } catch {
          /* уже отключён */
        }
      }, 2200);
    }
    this.gain = c.createGain();
    this.gain.gain.setValueAtTime(0.0001, now);
    this.gain.gain.linearRampToValueAtTime(1, now + 2);
    this.gain.connect(a.musicBus);
    this.step = 0;
    this.next = now + 0.1;
  }

  update() {
    const a = this.a;
    const cf = this.cfg;
    if (!a.ctx || !this.gain || cf === MOODS.silence) return;
    const c = a.ctx;
    const spb = 60 / cf.bpm / 2;
    if (this.next < c.currentTime - 0.5) this.next = c.currentTime + 0.05;
    let guard = 0;
    while (this.next < c.currentTime + 0.25 && guard++ < 8) {
      this.playStep(this.step, this.next, spb);
      this.step++;
      this.next += spb;
    }
  }

  playStep(s, t, spb) {
    const a = this.a;
    const cf = this.cfg;
    const sc = cf.major ? MAJ : MIN;
    const bar = Math.floor(s / 8);
    const pos = s % 8;
    const deg = PROG[bar % 4];
    const f = (d, oct) => 440 * Math.pow(2, (38 + sc[((d % 7) + 7) % 7] + 12 * oct - 69) / 12);
    const chord = [deg, deg + 2, deg + 4];
    if (cf.pad && pos === 0) for (const d of chord) a._part(['tone', { f: f(d, 1), f2: f(d, 1), d: spb * 8.5, v: 0.05 * cf.pad, w: 'sawtooth' }], this.gain, t, 1);
    if (cf.bell && Math.random() < cf.bell * (pos % 2 ? 0.5 : 1)) {
      const d = chord[Math.floor(Math.random() * 3)] + (Math.random() < 0.3 ? 7 : 0);
      a._part(['fm', { f: f(d, 3), ratio: 3, idx: 300, d: 1.6, v: 0.03 + 0.07 * cf.bell }], this.gain, t, 1);
    }
    if (cf.bass && (pos === 0 || pos === 4 || (cf.dark && pos === 6))) a._part(['tone', { f: f(deg, 0), f2: f(deg, 0), d: spb * 1.6, v: 0.16 * cf.bass, w: 'sawtooth' }], this.gain, t, 1);
    if (cf.tick && pos % 2 === 0) a._part(['noise', { type: 'bandpass', f: pos % 4 ? 1800 : 2400, f2: 1500, d: 0.03, v: 0.08 * cf.tick, q: 8, a: 0.002 }], this.gain, t, 1);
    if (cf.drums) {
      if (pos === 0 || pos === 4 || (cf.drums > 0.9 && pos === 7)) a._part(['tone', { f: 130, f2: 40, d: 0.2, v: 0.3 * cf.drums, w: 'sine' }], this.gain, t, 1);
      if (pos === 2 || pos === 6) a._part(['noise', { type: 'bandpass', f: 1800, f2: 900, d: 0.14, v: 0.2 * cf.drums, q: 0.8, a: 0.003 }], this.gain, t, 1);
      if (pos % 2) a._part(['noise', { type: 'highpass', f: 7000, f2: 7000, d: 0.03, v: 0.06 * cf.drums, q: 1, a: 0.002 }], this.gain, t, 1);
    }
  }

  stinger(name) {
    const a = this.a;
    if (!a.ctx) return;
    const t = a.ctx.currentTime + 0.02;
    (STING[name] || []).forEach((f, i) => a._part(['fm', { f, ratio: 2, idx: 300, d: 1.2, v: 0.15 }], a.musicBus, t + i * 0.16, 1));
  }
}

export { MOODS };
