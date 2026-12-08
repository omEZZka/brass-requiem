import * as THREE from 'three';
import * as geom from '../../src/gfx/geom.js';
import { RNG } from '../../src/core/mathutil.js';
import { PROPS_STRUCT } from '../../src/world/props_struct.js';

const NAMES = [
  'lamp_wall', 'lamp_hanging', 'lamp_post', 'lamp_desk', 'lamp_aether', 'chandelier', 'searchlight', 'candle', 'brazier',
  'pillar', 'beam', 'truss', 'railing', 'fence', 'gate_arch', 'catwalk', 'window', 'door_frame', 'chain', 'cable', 'vent_fan', 'grate', 'manhole', 'awning', 'sign', 'street_clock',
  'table', 'chair', 'stool', 'desk', 'workbench', 'shelf', 'bookshelf', 'cabinet', 'bed', 'cot', 'sofa', 'bench', 'crate', 'crate_stack', 'barrel', 'locker', 'rug', 'market_stall', 'cart',
  'planter', 'tree', 'hedge', 'fountain', 'statue', 'tombstone',
  'gramophone', 'music_box', 'telescope', 'orrery', 'globe', 'book_pile', 'papers', 'bottles', 'tools', 'stove', 'painting', 'poster', 'blueprint_board', 'banner',
];

const MATERIALS = [
  'brass', 'brass_dark', 'brass_polished', 'copper', 'copper_oxidized', 'bronze', 'iron', 'iron_rusty', 'steel', 'steel_dark', 'gold',
  'stone_blocks', 'stone_smooth', 'stone_dark', 'cobble', 'brick_red', 'brick_dark', 'concrete', 'plaster', 'marble', 'tiles_checker', 'slate', 'rock',
  'wood_planks', 'wood_dark', 'wood_panel', 'parquet', 'wood_rough',
  'leather', 'fabric_red', 'fabric_green', 'fabric_dark', 'canvas', 'rubber', 'coal', 'dirt', 'gravel', 'grass', 'hedge', 'glass', 'glass_frosted', 'parchment', 'carpet_red', 'carpet_green', 'water', 'black', 'white', 'skin',
  'glow_lamp', 'glow_aether', 'glow_ember', 'glow_red', 'glow_green', 'glow_gold', 'glow_amber', 'glow_violet',
];

const EMITTER_TYPES = ['steam', 'smoke', 'sparks', 'embers', 'dust'];
const SURFACES = ['metal', 'wood', 'stone', 'glass', 'cloth', 'dirt', 'water', 'flesh'];
const MAX_TRIS = 6000;
const SIMPLE = {
  candle: 800, papers: 800, bottles: 900, book_pile: 800, tools: 1300, rug: 900, grate: 800, manhole: 1300,
  poster: 400, banner: 700, sign: 700, painting: 900, blueprint_board: 900, window: 700, cable: 800, tombstone: 900, globe: 900,
};

const CASES = {
  lamp_wall: [{}, { color: 0x5fe8ff, intensity: 20, distance: 8 }, { intensity: 45, distance: 14 }],
  lamp_hanging: [{}, { len: 0.6 }, { len: 2.4, intensity: 60, distance: 16 }],
  lamp_post: [{}, { h: 2.8, intensity: 40, distance: 12 }, { h: 5 }],
  lamp_desk: [{}, {}, {}],
  lamp_aether: [{}, { h: 1.6, intensity: 20, distance: 8 }, { h: 3.4, intensity: 60, distance: 18 }],
  chandelier: [{}, { r: 1.2, arms: 8 }, { r: 0.5, arms: 4 }],
  searchlight: [{}, { range: 12 }, { range: 60 }],
  candle: [{}, {}, {}],
  brazier: [{}, {}, {}],
  pillar: [{}, { h: 6, r: 0.45, mat: 'marble' }, { h: 2.6, r: 0.2, square: true, mat: 'stone_dark' }],
  beam: [{}, { len: 3, mat: 'iron', axis: 'z' }, { len: 10, mat: 'wood_planks' }],
  truss: [{}, { len: 4, h: 0.8 }, { len: 12, h: 2 }],
  railing: [{}, { len: 1.5, h: 0.9, mat: 'brass' }, { len: 6, h: 1.2, mat: 'steel_dark' }],
  fence: [{}, { len: 2, h: 1.2 }, { len: 8, h: 2.2 }],
  gate_arch: [{}, { w: 2, h: 2.6, mat: 'brick_red' }, { w: 4, h: 4.4, mat: 'marble' }],
  catwalk: [{}, { len: 3, w: 1, rail: 'none' }, { len: 10, w: 2, rail: 'left' }],
  window: [{}, { w: 1, h: 1.2, lit: true }, { w: 2.2, h: 2.4, lit: false }],
  door_frame: [{}, { w: 2, h: 2.8, round: true }, { w: 1, h: 2, mat: 'iron', round: false }],
  chain: [{}, { len: 1 }, { len: 6 }],
  cable: [{}, { a: [0, 0, 0], b: [0, -2, 4], sag: 0.9 }, { a: [-2, 3, 0], b: [2, 3, 0], sag: 0.2 }],
  vent_fan: [{}, { r: 0.35, speed: 6 }, { r: 1, speed: 0.5 }],
  grate: [{}, { w: 0.6, d: 0.6 }, { w: 2.4, d: 1.6 }],
  manhole: [{}, {}, {}],
  awning: [{}, { w: 3.6, d: 1.8, mat: 'fabric_green' }, { w: 1.4, d: 0.8, mat: 'canvas' }],
  sign: [{}, { text: 'ЛАВКА РЭТА', w: 2.4, h: 0.7, style: 'wood' }, { text: 'ОПАСНО', w: 1, h: 0.4, style: 'iron' }],
  street_clock: [{}, { h: 3 }, { h: 5.5 }],
  table: [{}, { w: 2.4, d: 1.1, h: 0.75, mat: 'wood_planks' }, { w: 1.2, h: 0.7, round: true, mat: 'wood_panel' }],
  chair: [{}, { mat: 'wood_planks' }, { mat: 'iron' }],
  stool: [{}, {}, {}],
  desk: [{}, { w: 1.4 }, { w: 2.4 }],
  workbench: [{}, { w: 1.6 }, { w: 3 }],
  shelf: [{}, { w: 1, h: 1.4, d: 0.3 }, { w: 2.4, h: 2.6, d: 0.5 }],
  bookshelf: [{}, { w: 1.2, h: 1.8 }, { w: 2.2, h: 3 }],
  cabinet: [{}, { w: 0.8, h: 1.4 }, { w: 1.8, h: 2.4 }],
  bed: [{}, {}, {}],
  cot: [{}, {}, {}],
  sofa: [{}, { w: 1.4 }, { w: 2.8 }],
  bench: [{}, { w: 1.2 }, { w: 3 }],
  crate: [{}, { size: 0.5, mat: 'wood_planks' }, { size: 1.4, mat: 'wood_dark' }],
  crate_stack: [{}, { n: 2, seed: 7 }, { n: 5, seed: 3 }],
  barrel: [{}, { h: 0.8, r: 0.3, mat: 'wood_planks' }, { h: 1.5, r: 0.55, mat: 'wood_rough' }],
  locker: [{}, { w: 0.4, h: 1.6 }, { w: 0.9, h: 2.2 }],
  rug: [{}, { w: 2, d: 3, mat: 'carpet_green' }, { w: 5, d: 1.2 }],
  market_stall: [{}, { w: 1.8, awning: 'fabric_green' }, { w: 3.2, awning: 'canvas' }],
  cart: [{}, {}, {}],
  planter: [{}, { w: 2, flowers: false }, { w: 0.8 }],
  tree: [{}, { h: 7, r: 3, kind: 'cypress' }, { h: 4, r: 1.6, kind: 'brass' }],
  hedge: [{}, { len: 2, h: 0.8, thick: 0.5 }, { len: 8, h: 2, thick: 1 }],
  fountain: [{}, { r: 1.4 }, { r: 3.4 }],
  statue: [{}, { h: 2, kind: 'automaton' }, { h: 3.2, kind: 'angel' }],
  tombstone: [{}, {}, {}],
  gramophone: [{}, {}, {}],
  music_box: [{}, {}, {}],
  telescope: [{}, {}, {}],
  orrery: [{}, { r: 0.9 }, { r: 2.4 }],
  globe: [{}, { r: 0.25 }, { r: 0.6 }],
  book_pile: [{}, { n: 2 }, { n: 7 }],
  papers: [{}, {}, {}],
  bottles: [{}, { n: 1 }, { n: 6 }],
  tools: [{}, {}, {}],
  stove: [{}, {}, {}],
  painting: [{}, { w: 2, h: 1.4, kind: 3 }, { w: 0.7, h: 1, kind: 5 }],
  poster: [{}, { w: 1, h: 1.4, kind: 1 }, { w: 0.5, h: 0.7, kind: 4 }],
  blueprint_board: [{}, { w: 2.2, h: 1.5, kind: 2 }, { w: 1.2, h: 0.9, kind: 5 }],
  banner: [{}, { w: 0.8, h: 2, mat: 'fabric_green' }, { w: 2, h: 4.5, mat: 'fabric_dark' }],
};

const WALL_PROPS = ['lamp_wall', 'window', 'vent_fan', 'awning', 'sign', 'painting', 'poster', 'blueprint_board', 'banner'];
const CEIL_PROPS = ['lamp_hanging', 'chandelier', 'chain', 'beam', 'truss'];
const FLOOR_PROPS = [
  'lamp_post', 'lamp_aether', 'searchlight', 'brazier', 'pillar', 'railing', 'fence', 'gate_arch', 'street_clock',
  'table', 'chair', 'stool', 'desk', 'workbench', 'shelf', 'bookshelf', 'cabinet', 'bed', 'cot', 'sofa', 'bench', 'crate', 'crate_stack', 'barrel', 'locker', 'market_stall', 'cart',
  'planter', 'tree', 'hedge', 'fountain', 'statue', 'tombstone', 'stove', 'telescope', 'orrery',
];

function makeMats(used) {
  const cache = new Map();
  return {
    get(name) {
      if (!MATERIALS.includes(name)) throw new Error(`материал "${name}" отсутствует в CATALOG §1`);
      used.add(name);
      let m = cache.get(name);
      if (!m) {
        m = new THREE.MeshStandardMaterial();
        m.name = name;
        m.userData = { tile: 1, surface: 'metal' };
        cache.set(name, m);
      }
      return m;
    },
  };
}

function boxOf(group) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  group.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  group.traverse((o) => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      if (v.x < min[0]) min[0] = v.x;
      if (v.y < min[1]) min[1] = v.y;
      if (v.z < min[2]) min[2] = v.z;
      if (v.x > max[0]) max[0] = v.x;
      if (v.y > max[1]) max[1] = v.y;
      if (v.z > max[2]) max[2] = v.z;
    }
  });
  return { min, max };
}

function countInside(group, mn, mx) {
  let n = 0;
  group.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  group.traverse((o) => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      if (v.x > mn[0] && v.x < mx[0] && v.y > mn[1] && v.y < mx[1] && v.z > mn[2] && v.z < mx[2]) n++;
    }
  });
  return n;
}

function checkMesh(name, mesh, stats) {
  const geo = mesh.geometry;
  if (geo.index) throw new Error(`${name}: индексированная геометрия`);
  for (const a of ['position', 'normal', 'uv']) if (!geo.attributes[a]) throw new Error(`${name}: нет атрибута ${a}`);
  for (const a of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(a)) throw new Error(`${name}: лишний атрибут ${a}`);
  for (const a of ['position', 'normal', 'uv']) {
    const arr = geo.attributes[a].array;
    for (let i = 0; i < arr.length; i++) if (!Number.isFinite(arr[i])) throw new Error(`${name}: NaN в атрибуте ${a}`);
  }
  if (geo.attributes.position.count % 3 !== 0) throw new Error(`${name}: число вершин не кратно 3`);
  const mat = mesh.material;
  if (!mat || !mat.isMaterial) throw new Error(`${name}: нет материала`);
  if (!mat.userData || typeof mat.userData !== 'object') throw new Error(`${name}: у материала нет userData`);
  if (!(mat.userData.tile > 0)) throw new Error(`${name}: material.userData.tile не задан`);
  stats.tris += geo.attributes.position.count / 3;
  stats.meshes++;
}

function checkCollider(name, c) {
  if (!c || !Array.isArray(c.min) || !Array.isArray(c.max)) throw new Error(`${name}: коллайдер без min/max`);
  if (c.min.length !== 3 || c.max.length !== 3) throw new Error(`${name}: коллайдер не 3D`);
  for (let i = 0; i < 3; i++) {
    if (!Number.isFinite(c.min[i]) || !Number.isFinite(c.max[i])) throw new Error(`${name}: NaN в коллайдере`);
    if (!(c.min[i] < c.max[i])) throw new Error(`${name}: коллайдер min >= max по оси ${i}`);
  }
  if (!SURFACES.includes(c.surface)) throw new Error(`${name}: неизвестная поверхность "${c.surface}"`);
}

function checkLight(name, l) {
  if (!Array.isArray(l.pos) || l.pos.length !== 3) throw new Error(`${name}: light.pos`);
  for (let i = 0; i < 3; i++) if (!Number.isFinite(l.pos[i])) throw new Error(`${name}: NaN в light.pos`);
  if (!Number.isFinite(l.color)) throw new Error(`${name}: light.color`);
  if (!(l.intensity > 0)) throw new Error(`${name}: light.intensity`);
  if (!(l.distance > 0)) throw new Error(`${name}: light.distance`);
  if (!(l.flicker >= 0 && l.flicker <= 1)) throw new Error(`${name}: light.flicker`);
}

function checkEmitter(name, e) {
  if (!EMITTER_TYPES.includes(e.type)) throw new Error(`${name}: неизвестный тип эмиттера "${e.type}"`);
  if (!Array.isArray(e.pos) || e.pos.length !== 3) throw new Error(`${name}: emitter.pos`);
  if (!Array.isArray(e.dir) || e.dir.length !== 3) throw new Error(`${name}: emitter.dir`);
  for (let i = 0; i < 3; i++) if (!Number.isFinite(e.pos[i]) || !Number.isFinite(e.dir[i])) throw new Error(`${name}: NaN в эмиттере`);
  if (!(e.rate > 0)) throw new Error(`${name}: emitter.rate`);
  if (!(e.spread >= 0 && e.spread <= 1)) throw new Error(`${name}: emitter.spread`);
}

function checkSound(name, s) {
  if (typeof s.name !== 'string' || !s.name) throw new Error(`${name}: sound.name`);
  if (!Array.isArray(s.pos) || s.pos.length !== 3) throw new Error(`${name}: sound.pos`);
  if (!(s.volume > 0 && s.volume <= 1)) throw new Error(`${name}: sound.volume`);
}

function checkProp(name, params, stats) {
  const P = { mats: makeMats(stats.used), geom, rng: new RNG(4242), THREE };
  const group = PROPS_STRUCT[name](P, params);
  if (!(group instanceof THREE.Group)) throw new Error(`${name}: не THREE.Group`);
  const ud = group.userData;
  let dynMesh = 0;
  group.traverse((o) => {
    if (!o.isMesh) return;
    checkMesh(name, o, stats);
    let dyn = false;
    for (let p = o; p; p = p.parent) if (p.userData && p.userData.dynamic) dyn = true;
    if (dyn) dynMesh++;
    if (o.parent === group && dyn) throw new Error(`${name}: динамический меш вне подгруппы`);
  });
  if (stats.meshes === 0) throw new Error(`${name}: нет мешей`);
  if (ud.colliders) {
    if (!Array.isArray(ud.colliders)) throw new Error(`${name}: colliders не массив`);
    for (const c of ud.colliders) checkCollider(name, c);
  }
  if (ud.lights) {
    if (!Array.isArray(ud.lights) || !ud.lights.length) throw new Error(`${name}: lights не массив`);
    for (const l of ud.lights) checkLight(name, l);
  }
  if (ud.emitters) {
    if (!Array.isArray(ud.emitters) || !ud.emitters.length) throw new Error(`${name}: emitters не массив`);
    for (const e of ud.emitters) checkEmitter(name, e);
  }
  if (ud.sounds) {
    if (!Array.isArray(ud.sounds)) throw new Error(`${name}: sounds не массив`);
    for (const s of ud.sounds) checkSound(name, s);
  }
  if (ud.animate) {
    if (typeof ud.animate !== 'function') throw new Error(`${name}: animate не функция`);
    if (!dynMesh) throw new Error(`${name}: есть animate, но нет динамических мешей`);
    for (let i = 0; i < 300; i++) {
      const t = (i / 299) * 5;
      ud.animate(t, 5 / 299, group);
    }
    group.traverse((o) => {
      if (!o.isMesh) return;
      const r = o.matrix;
      for (const v of [r.elements[0], r.elements[5], r.elements[10], r.elements[12], r.elements[13], r.elements[14]]) {
        if (!Number.isFinite(v)) throw new Error(`${name}: NaN в матрице после animate`);
      }
    });
  } else if (dynMesh) {
    throw new Error(`${name}: динамические меши без animate`);
  }
  const limit = SIMPLE[name] || MAX_TRIS;
  if (stats.tris > limit) throw new Error(`${name}: ${stats.tris} треугольников > бюджета ${limit}`);
  if (stats.tris < 12) throw new Error(`${name}: слишком мало треугольников (${stats.tris})`);
  return group;
}

function checkOrientation(name, group) {
  const b = boxOf(group);
  if (WALL_PROPS.includes(name) && b.min[2] < -0.03) throw new Error(`${name}: настенный пропс уходит за стену (z=${b.min[2].toFixed(3)})`);
  if (CEIL_PROPS.includes(name) && b.max[1] > 0.03) throw new Error(`${name}: потолочный пропс выше точки крепления (y=${b.max[1].toFixed(3)})`);
  if (FLOOR_PROPS.includes(name) && (b.min[1] < -0.03 || b.min[1] > 0.02)) throw new Error(`${name}: напольный пропс не стоит на y=0 (y=${b.min[1].toFixed(3)})`);
  return b;
}

export default function () {
  for (const n of NAMES) if (typeof PROPS_STRUCT[n] !== 'function') throw new Error(`пропс "${n}" не реализован`);
  for (const n of Object.keys(PROPS_STRUCT)) if (!NAMES.includes(n)) throw new Error(`лишний пропс "${n}" (нет в CATALOG §2)`);

  const used = new Set();
  const report = [];
  let total = 0;
  for (const name of NAMES) {
    const sets = CASES[name];
    if (!sets || sets.length < 2) throw new Error(`тест: для "${name}" нужно 2–3 набора параметров`);
    let worst = 0;
    for (let i = 0; i < sets.length; i++) {
      const stats = { tris: 0, meshes: 0, used };
      const group = checkProp(name, sets[i], stats);
      const b = checkOrientation(name, group);
      if (i === 0) report.push({ name, tris: stats.tris, meshes: stats.meshes, size: b.max.map((v, k) => +(v - b.min[k]).toFixed(2)) });
      worst = Math.max(worst, stats.tris);
      total += stats.tris;
    }
    if (worst > MAX_TRIS) throw new Error(`${name}: превышен общий бюджет (${worst})`);
  }

  const dims = (name, params) => boxOf(PROPS_STRUCT[name]({ mats: makeMats(new Set()), geom, rng: new RNG(1), THREE }, params));
  const near = (v, t, eps, what) => {
    if (Math.abs(v - t) > eps) throw new Error(`${what}: ${v.toFixed(3)} вместо ${t}`);
  };
  let b = dims('table', { w: 1.6, d: 0.9, h: 0.8 });
  near(b.max[1], 0.8, 0.02, 'высота стола');
  near(b.max[0] - b.min[0], 1.6, 0.05, 'ширина стола');
  near(b.max[2] - b.min[2], 0.9, 0.05, 'глубина стола');
  b = dims('table', { w: 1.2, h: 0.7, round: true });
  near(b.max[1], 0.7, 0.02, 'высота круглого стола');
  b = dims('chair', {});
  near(b.max[1], 0.95, 0.06, 'высота стула');
  if (countInside(PROPS_STRUCT.chair({ mats: makeMats(new Set()), geom, rng: new RNG(1), THREE }, {}), [-0.15, 0.46, -0.15], [0.15, 0.6, 0.15]) === 0) throw new Error('стул: сиденье не на высоте ~0.45');
  b = dims('door_frame', { w: 1.4, h: 2.4 });
  near(b.max[1], 2.4 + 0.16, 0.08, 'высота дверного портала');
  if (countInside(PROPS_STRUCT.door_frame({ mats: makeMats(new Set()), geom, rng: new RNG(1), THREE }, { w: 1.4, h: 2.4 }), [-0.68, 0.02, -0.14], [0.68, 2.38, 0.14]) > 0) throw new Error('door_frame: проём заполнен геометрией');
  if (countInside(PROPS_STRUCT.door_frame({ mats: makeMats(new Set()), geom, rng: new RNG(1), THREE }, { w: 2, h: 2.8, round: true }), [-0.98, 0.02, -0.14], [0.98, 2.78, 0.14]) > 0) throw new Error('door_frame (round): проём заполнен геометрией');
  if (countInside(PROPS_STRUCT.gate_arch({ mats: makeMats(new Set()), geom, rng: new RNG(1), THREE }, { w: 3, h: 3.4 }), [-1.48, 0.02, -0.29], [1.48, 3.38, 0.29]) > 0) throw new Error('gate_arch: проём заполнен геометрией');
  b = dims('pillar', { h: 4, r: 0.3 });
  near(b.max[1], 4, 0.02, 'высота колонны');
  b = dims('barrel', { h: 1.1, r: 0.4 });
  near(b.max[1], 1.1, 0.03, 'высота бочки');
  near(b.max[0] - b.min[0], 0.86, 0.06, 'диаметр бочки');
  b = dims('crate', { size: 1 });
  near(b.max[1], 1, 0.02, 'высота ящика');
  b = dims('lamp_post', { h: 3.6 });
  if (b.max[1] > 3.65 || b.max[1] < 3.3) throw new Error(`lamp_post: высота ${b.max[1].toFixed(2)} не ~h`);
  b = dims('catwalk', { len: 6, w: 1.4 });
  if (b.max[1] < 1) throw new Error('catwalk: нет перил');
  if (b.min[1] > -0.02) throw new Error('catwalk: настил не на y=0');
  near(b.max[0] - b.min[0], 6, 0.12, 'длина мостка');
  b = dims('street_clock', { h: 4 });
  if (b.max[1] > 4.1 || b.max[1] < 3.6) throw new Error(`street_clock: высота ${b.max[1].toFixed(2)} не ~h`);
  b = dims('fence', { len: 4, h: 1.6 });
  if (b.max[1] > 1.85 || b.max[1] < 1.55) throw new Error(`fence: высота ${b.max[1].toFixed(2)} не ~h`);
  b = dims('railing', { len: 3, h: 1.05 });
  if (b.max[1] > 1.15 || b.max[1] < 1.0) throw new Error(`railing: высота ${b.max[1].toFixed(2)} не ~h`);
  b = dims('bookshelf', { w: 1.6, h: 2.4 });
  near(b.max[1], 2.4, 0.06, 'высота шкафа');
  b = dims('hedge', { len: 4, h: 1.2, thick: 0.7 });
  if (b.max[1] > 1.4 || b.max[1] < 1.15) throw new Error(`hedge: высота ${b.max[1].toFixed(2)} не ~h`);
  b = dims('tree', { h: 5, r: 2.2, kind: 'oak' });
  if (b.max[1] > 5.4 || b.max[1] < 4.4) throw new Error(`tree: высота ${b.max[1].toFixed(2)} не ~h`);
  b = dims('statue', { h: 2.6 });
  if (b.max[1] > 2.75 || b.max[1] < 2.3) throw new Error(`statue: высота ${b.max[1].toFixed(2)} не ~h`);
  b = dims('locker', { w: 0.6, h: 2 });
  near(b.max[1], 2, 0.05, 'высота шкафчика');
  b = dims('chain', { len: 3 });
  if (b.min[1] > -2.8 || b.min[1] < -3.3) throw new Error(`chain: длина ${(-b.min[1]).toFixed(2)} не ~len`);
  b = dims('beam', { len: 6 });
  near(b.max[0] - b.min[0], 6, 0.1, 'длина балки');
  b = dims('cable', { a: [0, 0, 0], b: [3, 0, 0], sag: 0.5 });
  if (b.min[1] > -0.45 || b.min[1] < -0.65) throw new Error(`cable: провис ${(-b.min[1]).toFixed(2)} не ~sag`);

  const canvasProps = ['sign', 'painting', 'poster', 'blueprint_board', 'banner'];
  for (const name of canvasProps) {
    const a = PROPS_STRUCT[name]({ mats: makeMats(new Set()), geom, rng: new RNG(1), THREE }, {});
    const c = PROPS_STRUCT[name]({ mats: makeMats(new Set()), geom, rng: new RNG(1), THREE }, {});
    let ma = null;
    let mc = null;
    a.traverse((o) => {
      if (o.isMesh && o.material.userData.canvas) ma = o.material;
    });
    c.traverse((o) => {
      if (o.isMesh && o.material.userData.canvas) mc = o.material;
    });
    if (!ma || !ma.map || !ma.map.image) throw new Error(`${name}: нет canvas-текстуры`);
    if (ma !== mc) throw new Error(`${name}: canvas-материал не кэшируется`);
  }

  const lights = { lamp_wall: 1, lamp_hanging: 1, lamp_post: 1, lamp_desk: 1, lamp_aether: 1, chandelier: 1, searchlight: 1, candle: 1, brazier: 1, stove: 1, tombstone: 1 };
  for (const [name, n] of Object.entries(lights)) {
    const g = PROPS_STRUCT[name]({ mats: makeMats(new Set()), geom, rng: new RNG(1), THREE }, {});
    if (!g.userData.lights || g.userData.lights.length < n) throw new Error(`${name}: нет userData.lights`);
  }
  const emitters = { manhole: 1, brazier: 2, stove: 2, fountain: 1 };
  for (const [name, n] of Object.entries(emitters)) {
    const g = PROPS_STRUCT[name]({ mats: makeMats(new Set()), geom, rng: new RNG(1), THREE }, {});
    if (!g.userData.emitters || g.userData.emitters.length < n) throw new Error(`${name}: нет userData.emitters`);
  }
  const colliders = ['lamp_post', 'lamp_aether', 'searchlight', 'brazier', 'pillar', 'railing', 'fence', 'gate_arch', 'catwalk', 'street_clock', 'table', 'chair', 'stool', 'desk', 'workbench', 'shelf', 'bookshelf', 'cabinet', 'bed', 'cot', 'sofa', 'bench', 'crate', 'crate_stack', 'barrel', 'locker', 'market_stall', 'cart', 'planter', 'tree', 'hedge', 'fountain', 'statue', 'tombstone', 'stove'];
  for (const name of colliders) {
    const g = PROPS_STRUCT[name]({ mats: makeMats(new Set()), geom, rng: new RNG(1), THREE }, {});
    if (!g.userData.colliders || !g.userData.colliders.length) throw new Error(`${name}: нет userData.colliders`);
  }
  const noColliders = ['candle', 'papers', 'bottles', 'book_pile', 'tools', 'rug', 'gramophone', 'music_box', 'globe', 'poster', 'banner', 'sign', 'painting'];
  for (const name of noColliders) {
    const g = PROPS_STRUCT[name]({ mats: makeMats(new Set()), geom, rng: new RNG(1), THREE }, {});
    if (g.userData.colliders && g.userData.colliders.length) throw new Error(`${name}: мелкий декор не должен иметь коллайдеров`);
  }

  const animated = ['searchlight', 'vent_fan', 'street_clock', 'gramophone', 'music_box', 'orrery', 'globe'];
  for (const name of animated) {
    const g = PROPS_STRUCT[name]({ mats: makeMats(new Set()), geom, rng: new RNG(1), THREE }, {});
    if (typeof g.userData.animate !== 'function') throw new Error(`${name}: нет userData.animate`);
  }

  const errs = [];
  const origWarn = console.warn;
  console.warn = (...a) => errs.push(a.join(' '));
  for (const name of NAMES) PROPS_STRUCT[name]({ mats: makeMats(new Set()), geom, rng: new RNG(1), THREE }, CASES[name][0]);
  console.warn = origWarn;
  if (errs.length) throw new Error(`предупреждения при создании пропсов:\n${errs.join('\n')}`);

  const lines = report.map((r) => `${r.name}:${r.tris}t/${r.meshes}m`).join(' ');
  console.log(`props_struct: ${NAMES.length} пропсов, ${total} треугольников суммарно, материалов запрошено ${used.size}`);
  console.log(lines);
}
