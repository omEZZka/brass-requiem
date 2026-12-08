import { EV } from './globals.js';

export const SETTING_DEFAULTS = {
  quality: 'high',
  texSize: 512,
  renderScale: 1.0,
  bloom: true,
  bloomStrength: 0.7,
  shadows: true,
  particles: 1.0,
  lights: 6,
  fov: 75,
  sensitivity: 1.0,
  invertY: false,
  master: 0.8,
  music: 0.6,
  sfx: 0.9,
  touch: 'auto',
  difficulty: 'normal',
  subtitles: true,
  headBob: true,
  showFps: false,
};

export const QUALITY_PRESETS = {
  low: { texSize: 256, renderScale: 0.7, bloom: false, shadows: false, particles: 0.5, lights: 4 },
  medium: { texSize: 512, renderScale: 0.85, bloom: true, shadows: false, particles: 0.75, lights: 5 },
  high: { texSize: 512, renderScale: 1.0, bloom: true, shadows: true, particles: 1.0, lights: 6 },
  ultra: { texSize: 1024, renderScale: 1.0, bloom: true, shadows: true, particles: 1.0, lights: 8 },
};

const KEY = 'brass.settings.v1';

export class Settings {
  constructor() {
    this.values = { ...SETTING_DEFAULTS };
    this.fresh = false;
    this.load();
  }

  load() {
    try {
      const raw = globalThis.localStorage ? globalThis.localStorage.getItem(KEY) : null;
      if (!raw) {
        this.fresh = true;
        return;
      }
      const obj = JSON.parse(raw);
      for (const k of Object.keys(SETTING_DEFAULTS)) {
        if (obj[k] !== undefined && typeof obj[k] === typeof SETTING_DEFAULTS[k]) this.values[k] = obj[k];
      }
    } catch {
      /* повреждённые настройки — берём значения по умолчанию */
    }
  }

  save() {
    try {
      if (globalThis.localStorage) globalThis.localStorage.setItem(KEY, JSON.stringify(this.values));
    } catch {
      /* хранилище недоступно — настройки живут до закрытия */
    }
  }

  get(key) {
    return this.values[key];
  }

  set(key, value) {
    if (!(key in SETTING_DEFAULTS)) {
      console.warn(`[settings] неизвестный ключ "${key}"`);
      return;
    }
    if (this.values[key] === value) return;
    this.values[key] = value;
    if (key === 'quality' && QUALITY_PRESETS[value]) {
      Object.assign(this.values, QUALITY_PRESETS[value]);
    }
    this.save();
    globalThis.dispatchEvent?.(new globalThis.CustomEvent('brass:setting', { detail: { key, value } }));
    if (globalThis.G && globalThis.G.bus) globalThis.G.bus.emit(EV.SETTINGS_CHANGED, { key, value });
  }

  applyQuality(name) {
    if (!QUALITY_PRESETS[name]) return;
    this.values.quality = name;
    Object.assign(this.values, QUALITY_PRESETS[name]);
    this.save();
    if (globalThis.G && globalThis.G.bus) globalThis.G.bus.emit(EV.SETTINGS_CHANGED, { key: 'quality', value: name });
  }

  all() {
    return { ...this.values };
  }

  reset() {
    this.values = { ...SETTING_DEFAULTS };
    this.save();
  }
}
