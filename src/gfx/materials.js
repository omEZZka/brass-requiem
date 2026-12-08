import * as THREE from 'three';
import { G } from '../core/globals.js';
import { Fields, patternMaps, albedoMaps, ormMaps, normalMaps, flatMaps, dataTexture } from './textures.js';

const D = (name, label, kind, tile, surface, params) => ({ name, label, kind, tile, surface, ...params });

const DEFS = [
  D('brass', 'Латунь', 'metal', 1.2, 'metal', { pat: 'warm', orm: 'warm', ns: 0.02, c0: 0xc9a45c, c1: 0x9a7a3e, c2: 0x4d5a45, patina: 0.4, rough: 0.4, diel: 0.55 }),
  D('brass_dark', 'Тёмная латунь', 'metal', 1.2, 'metal', { pat: 'warm', orm: 'tarnish', ns: 0.02, c0: 0x8a6c3c, c1: 0x5c4422, c2: 0x2f3a30, patina: 0.7, rough: 0.55, diel: 0.5 }),
  D('brass_polished', 'Полированная латунь', 'metal', 1.2, 'metal', { pat: 'warm', orm: 'polished', ns: 0.02, nscale: 0.6, c0: 0xe0c078, c1: 0xc09a4e, c2: 0x8a7a55, patina: 0.15, rough: 0.16, diel: 0.3, bright: 0.2 }),
  D('copper', 'Медь', 'metal', 1.2, 'metal', { pat: 'warm', orm: 'warm', ns: 0.02, c0: 0xc0763e, c1: 0x8f5028, c2: 0x4f8f7a, patina: 0.45, rough: 0.4, diel: 0.55 }),
  D('copper_oxidized', 'Окисленная медь', 'metal', 1.2, 'metal', { pat: 'warm', orm: 'oxidized', ns: 0.02, nscale: 1.3, c0: 0x8a5a3a, c1: 0x5f4030, c2: 0x5fa08c, patina: 0.9, rough: 0.62, diel: 0.9, bright: 0.15 }),
  D('bronze', 'Бронза', 'metal', 1.2, 'metal', { pat: 'warm', orm: 'warm', ns: 0.02, c0: 0xa37440, c1: 0x704a26, c2: 0x3f4a3a, patina: 0.5, rough: 0.4, diel: 0.55 }),
  D('gold', 'Золото', 'metal', 1.0, 'metal', { pat: 'warm', orm: 'warm', ns: 0.02, nscale: 0.7, c0: 0xd9b448, c1: 0xb08a28, c2: 0x8a7a40, patina: 0.15, rough: 0.4, diel: 0.55, bright: 0.2 }),
  D('iron', 'Железо', 'rust', 1.2, 'metal', { ns: 0.03, c0: 0x55565a, c1: 0x2e2e31, c2: 0x7a3f1e, c3: 0x4a2412, rough: 0.5, rustLo: 0.56, rustHi: 0.8 }),
  D('iron_rusty', 'Ржавое железо', 'rust', 1.2, 'metal', { ns: 0.04, c0: 0x5a4a40, c1: 0x38291f, c2: 0x8f4a22, c3: 0x4f2612, rough: 0.55, rustLo: 0.26, rustHi: 0.5 }),
  D('steel', 'Сталь', 'metal', 1.2, 'metal', { pat: 'warm', orm: 'steel', ns: 0.02, nscale: 0.7, c0: 0xa4a8ad, c1: 0x7a7e84, c2: 0x5a5d60, patina: 0.25, rough: 0.28, diel: 0.4, bright: 0.25 }),
  D('steel_dark', 'Тёмная сталь', 'rust', 1.2, 'metal', { ns: 0.03, c0: 0x4a4f56, c1: 0x2a2e34, c2: 0x5a3a28, c3: 0x35231a, rough: 0.42, rustLo: 0.64, rustHi: 0.88 }),

  D('stone_blocks', 'Каменные блоки', 'blocks', 2.5, 'stone', { ns: 0.07, rows: 4, cols: 3, gap: 0.012, c0: 0x8a8378, c1: 0x6b655c, c2: 0x3f3a34, rough: 0.85 }),
  D('stone_smooth', 'Гладкий камень', 'stone', 2.5, 'stone', { pat: 'smooth', ns: 0.04, crack: 0.5, pits: 0.4, c0: 0x9a958c, c1: 0x7d7870, c2: 0x4a4540, rough: 0.8 }),
  D('stone_dark', 'Тёмный камень', 'stone', 2.5, 'stone', { pat: 'smooth', ns: 0.04, crack: 0.5, pits: 0.4, c0: 0x55524d, c1: 0x3a3835, c2: 0x1f1d1b, rough: 0.8, stain: 0.7 }),
  D('cobble', 'Брусчатка', 'cobble', 2.5, 'stone', { ns: 0.09, c0: 0x7a756c, c1: 0x5c5850, c2: 0x2c2925, rough: 0.85 }),
  D('brick_red', 'Красный кирпич', 'brick', 2.5, 'stone', { pat: 'brick', ns: 0.06, rows: 8, cols: 4, c0: 0x93442f, c1: 0x6b2e22, c2: 0x8a8272, c3: 0x2a2420, rough: 0.85, soot: 0.45 }),
  D('brick_dark', 'Тёмный кирпич', 'brick', 2.5, 'stone', { pat: 'brick', ns: 0.06, rows: 8, cols: 4, c0: 0x4f3d36, c1: 0x332826, c2: 0x5a554d, c3: 0x181512, rough: 0.85, soot: 0.6 }),
  D('concrete', 'Бетон', 'stone', 3, 'stone', { ns: 0.045, lines: 4, crack: 0.8, pits: 0.7, c0: 0x8f8c86, c1: 0x76736d, c2: 0x4f4c47, rough: 0.88 }),
  D('plaster', 'Штукатурка', 'stone', 3, 'stone', { ns: 0.035, crack: 0.9, pits: 0.2, bump: 0.7, c0: 0xb5ab98, c1: 0x9a907c, c2: 0x5f574a, rough: 0.9, stain: 0.7 }),
  D('marble', 'Мрамор', 'marble', 2.5, 'stone', { ns: 0.012, c0: 0xd8d2c6, c1: 0xbdb6a8, c2: 0x6a5f55, rough: 0.18 }),
  D('tiles_checker', 'Плитка', 'tiles', 2, 'stone', { ns: 0.03, count: 4, c0: 0xcfc6b4, c1: 0x2a2a2e, c2: 0x4a4640, rough: 0.25 }),
  D('slate', 'Сланец', 'slate', 2.5, 'stone', { ns: 0.06, c0: 0x4a5058, c1: 0x33383e, c2: 0x1c1f22, rough: 0.6 }),
  D('rock', 'Скала', 'rock', 3, 'stone', { ns: 0.1, c0: 0x6f6a62, c1: 0x4c4841, c2: 0x2a2724, rough: 0.9 }),

  D('wood_planks', 'Доски', 'planks', 2, 'wood', { pat: 'planks', ns: 0.05, boards: 4, c0: 0x7a5a3a, c1: 0x4f3824, c2: 0x1e1610, rough: 0.75 }),
  D('wood_dark', 'Тёмное дерево', 'wood', 2, 'wood', { ns: 0.04, c0: 0x4a3323, c1: 0x2c1e14, c2: 0x6a4a30, rough: 0.6, wear: 0.3 }),
  D('wood_panel', 'Деревянные панели', 'panel', 2, 'wood', { ns: 0.06, count: 2, c0: 0x5a3d28, c1: 0x3a2618, c2: 0x1a1009, rough: 0.5 }),
  D('parquet', 'Паркет', 'parquet', 2, 'wood', { ns: 0.04, count: 4, c0: 0x8a6238, c1: 0x6a4a2a, c2: 0x2a1c10, rough: 0.4 }),
  D('wood_rough', 'Грубое дерево', 'planks', 2, 'wood', { ns: 0.06, boards: 5, sawn: 1, c0: 0x7d6a55, c1: 0x55463a, c2: 0x2a221c, rough: 0.9, dirt: 0.6 }),

  D('leather', 'Кожа', 'leather', 1, 'cloth', { ns: 0.04, c0: 0x6a3f26, c1: 0x3a2012, c2: 0x8f5f3c, rough: 0.55, wear: 0.5 }),
  D('fabric_red', 'Красная ткань', 'weave', 1, 'cloth', { pat: 'fabric', ns: 0.03, threads: 44, c0: 0x8a1f1f, c1: 0x5a1212, c2: 0x3a2a20, rough: 0.9 }),
  D('fabric_green', 'Зелёная ткань', 'weave', 1, 'cloth', { pat: 'fabric', ns: 0.03, threads: 44, c0: 0x2f5a3a, c1: 0x1c3a26, c2: 0x2a3020, rough: 0.9 }),
  D('fabric_dark', 'Тёмная ткань', 'weave', 1, 'cloth', { pat: 'fabric', ns: 0.03, threads: 44, c0: 0x2e2a2c, c1: 0x1c1a1c, c2: 0x3a3530, rough: 0.9 }),
  D('canvas', 'Парусина', 'weave', 1, 'cloth', { ns: 0.035, threads: 28, c0: 0xa89a7a, c1: 0x867a60, c2: 0x5a5040, rough: 0.92 }),
  D('rubber', 'Резина', 'rubber', 1, 'cloth', { ns: 0.03, c0: 0x2a2a2c, c1: 0x141416, rough: 0.85 }),
  D('coal', 'Уголь', 'coal', 1.5, 'stone', { ns: 0.08, c0: 0x202328, c1: 0x0e0f12, c2: 0x050506, rough: 0.4 }),
  D('dirt', 'Земля', 'dirt', 3, 'dirt', { ns: 0.06, c0: 0x5a4634, c1: 0x3f3024, c2: 0x6f6a60, rough: 0.95 }),
  D('gravel', 'Гравий', 'gravel', 2, 'dirt', { ns: 0.08, c0: 0x7d766c, c1: 0x5f5950, c2: 0x8a7a66, c3: 0x2a2723, rough: 0.85 }),
  D('grass', 'Трава', 'grass', 3, 'dirt', { ns: 0.07, c0: 0x2f4a22, c1: 0x4a6a2e, c2: 0x6a6a34, rough: 0.9 }),
  D('hedge', 'Живая изгородь', 'hedge', 2, 'dirt', { ns: 0.09, c0: 0x2a4a22, c1: 0x1a3016, c2: 0x0c160a, rough: 0.85 }),
  D('glass', 'Стекло', 'glass', 1, 'glass', { glass: true, color: 0xbfe6e6, opacity: 0.25, rough: 0.05, env: 2.5 }),
  D('glass_frosted', 'Матовое стекло', 'frost', 1, 'glass', { ns: 0.02, c0: 0xdcecf0, c1: 0xc4d8dc, rough: 0.45, transparent: true, opacity: 0.35, env: 2 }),
  D('parchment', 'Пергамент', 'parchment', 1, 'cloth', { ns: 0.02, c0: 0xd8c8a0, c1: 0xb8a47c, c2: 0x8a7654, rough: 0.8 }),
  D('carpet_red', 'Красный ковёр', 'carpet', 2, 'cloth', { pat: 'carpet', ns: 0.03, c0: 0x7a1a1a, c1: 0xc8a45a, c2: 0x2a1a14, rough: 0.95 }),
  D('carpet_green', 'Зелёный ковёр', 'carpet', 2, 'cloth', { pat: 'carpet', ns: 0.03, c0: 0x1f4a34, c1: 0xc8b06a, c2: 0x14241c, rough: 0.95 }),
  D('water', 'Вода', 'water', 3, 'water', { ns: 0.05, c0: 0x1a4a50, c1: 0x0e2f36, rough: 0.08, transparent: true, opacity: 0.7, env: 2 }),
  D('black', 'Чёрный', 'flat', 1, 'stone', { flat: true, color: 0x0b0b0c, rough: 0.7 }),
  D('white', 'Белый', 'flat', 1, 'stone', { flat: true, color: 0xe6e2d8, rough: 0.6 }),
  D('skin', 'Кожа человека', 'skin', 1, 'flesh', { ns: 0.02, c0: 0xd8a888, c1: 0xb87860, c2: 0x8a5444, rough: 0.55 }),

  D('glow_lamp', 'Лампа', 'glow', 1, 'glass', { glow: true, color: 0xffc878, ei: 3 }),
  D('glow_aether', 'Эфир', 'glow', 1, 'glass', { glow: true, color: 0x5fe8ff, ei: 3.2 }),
  D('glow_ember', 'Угли', 'glow', 1, 'glass', { glow: true, color: 0xff6a1a, ei: 3 }),
  D('glow_red', 'Красный свет', 'glow', 1, 'glass', { glow: true, color: 0xff2a1a, ei: 3 }),
  D('glow_green', 'Зелёный свет', 'glow', 1, 'glass', { glow: true, color: 0x7dff6a, ei: 2.8 }),
  D('glow_gold', 'Золотой свет', 'glow', 1, 'glass', { glow: true, color: 0xffd76a, ei: 3 }),
  D('glow_amber', 'Янтарный свет', 'glow', 1, 'glass', { glow: true, color: 0xffa030, ei: 3 }),
  D('glow_violet', 'Фиолетовый свет', 'glow', 1, 'glass', { glow: true, color: 0xb48cff, ei: 3 }),
];

const DEF_BY_NAME = new Map(DEFS.map((d) => [d.name, d]));

export const MATERIAL_NAMES = DEFS.map((d) => d.name);

const FLAT_SIZE = 16;
const DEFAULT_SIZE = 256;
const YIELD_MS = 24;

const now = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

export class MaterialLibrary {
  constructor(opts = {}) {
    this._size = opts.texSize || 0;
    this._mats = new Map();
    this._textures = new Set();
    this._ready = false;
    this.size = 0;
  }

  async init(onProgress) {
    if (this._ready) {
      if (onProgress) onProgress(1, 'Материалы готовы');
      return this;
    }
    const size = this._size || (G.settings && G.settings.get ? G.settings.get('texSize') : 0) || DEFAULT_SIZE;
    this.size = size;
    const F = new Fields(size);
    const ctx = { F, pats: new Map(), norms: new Map(), orms: new Map(), flatNormal: null, flatOrm: null };
    const total = DEFS.length;
    let last = now();
    for (let k = 0; k < total; k++) {
      const d = DEFS[k];
      if (onProgress) onProgress(k / total, d.label);
      if (!this._mats.has(d.name)) this._build(d, ctx);
      if (now() - last > YIELD_MS) {
        await tick();
        last = now();
      }
    }
    ctx.pats.clear();
    F.free();
    this._ready = true;
    if (onProgress) onProgress(1, 'Материалы готовы');
    return this;
  }

  get(name) {
    let m = this._mats.get(name);
    if (m) return m;
    const d = DEF_BY_NAME.get(name);
    if (!d) {
      console.warn(`[mats] неизвестный материал "${name}" — подставлен "iron"`);
      m = this._mats.get('iron');
      if (m) return m;
      return this._buildOne(DEF_BY_NAME.get('iron'));
    }
    return this._buildOne(d);
  }

  has(name) {
    return this._mats.has(name) || DEF_BY_NAME.has(name);
  }

  names() {
    return MATERIAL_NAMES.slice();
  }

  dispose() {
    for (const m of this._mats.values()) m.dispose();
    for (const t of this._textures) t.dispose();
    this._mats.clear();
    this._textures.clear();
    this._ready = false;
  }

  _buildOne(d) {
    const size = this._size || (G.settings && G.settings.get ? G.settings.get('texSize') : 0) || DEFAULT_SIZE;
    this.size = size;
    const F = new Fields(size);
    const ctx = { F, pats: new Map(), norms: new Map(), orms: new Map(), flatNormal: null, flatOrm: null };
    const m = this._build(d, ctx);
    F.free();
    return m;
  }

  _tex(t) {
    this._textures.add(t);
    return t;
  }

  _build(d, ctx) {
    const F = ctx.F;
    let m;
    if (d.glow) {
      m = new THREE.MeshStandardMaterial({
        color: d.color,
        emissive: d.color,
        emissiveIntensity: d.ei ?? 3,
        roughness: 0.4,
        metalness: 0,
      });
    } else if (d.glass) {
      m = new THREE.MeshStandardMaterial({
        color: d.color,
        transparent: true,
        opacity: d.opacity,
        depthWrite: false,
        roughness: d.rough,
        metalness: 0,
        envMapIntensity: d.env ?? 2,
        side: THREE.DoubleSide,
      });
    } else if (d.flat) {
      const fm = flatMaps(FLAT_SIZE, d.color, d.rough, 0);
      const map = this._tex(dataTexture(fm.albedo, FLAT_SIZE, true));
      if (!ctx.flatNormal) ctx.flatNormal = this._tex(dataTexture(fm.normal, FLAT_SIZE, false));
      if (!ctx.flatOrm) ctx.flatOrm = this._tex(dataTexture(fm.orm, FLAT_SIZE, false));
      m = new THREE.MeshStandardMaterial({
        map,
        normalMap: ctx.flatNormal,
        roughnessMap: ctx.flatOrm,
        metalnessMap: ctx.flatOrm,
        aoMap: ctx.flatOrm,
        roughness: 1,
        metalness: 1,
      });
    } else {
      const patKey = `${d.kind}:${d.pat || d.name}`;
      let pat = ctx.pats.get(patKey);
      if (!pat) {
        pat = patternMaps(d.kind, F, d);
        ctx.pats.set(patKey, pat);
      }
      let normalMap = ctx.norms.get(patKey);
      if (!normalMap) {
        normalMap = this._tex(dataTexture(normalMaps(pat.h, F.N, d.ns ?? 0.04), F.N, false));
        ctx.norms.set(patKey, normalMap);
      }
      const ormKey = `${d.kind}:${d.orm || d.pat || d.name}`;
      let orm = ctx.orms.get(ormKey);
      if (!orm) {
        orm = this._tex(dataTexture(ormMaps(d.kind, F, d, pat), F.N, false));
        ctx.orms.set(ormKey, orm);
      }
      const map = this._tex(dataTexture(albedoMaps(d.kind, F, d, pat), F.N, true));
      m = new THREE.MeshStandardMaterial({
        map,
        normalMap,
        roughnessMap: orm,
        metalnessMap: orm,
        aoMap: orm,
        roughness: 1,
        metalness: 1,
      });
      const ns = d.nscale ?? 1;
      m.normalScale.set(ns, ns);
      if (d.transparent) {
        m.transparent = true;
        m.opacity = d.opacity;
        m.depthWrite = false;
      }
      if (d.env) m.envMapIntensity = d.env;
    }
    m.name = d.name;
    m.userData.tile = d.tile;
    m.userData.surface = d.surface;
    m.userData.emissive = !!d.glow;
    this._mats.set(d.name, m);
    return m;
  }
}
