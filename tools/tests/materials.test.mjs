import * as THREE from 'three';
import { MaterialLibrary, MATERIAL_NAMES } from '../../src/gfx/materials.js';
import { G } from '../../src/core/globals.js';

const CATALOG = [
  'brass', 'brass_dark', 'brass_polished', 'copper', 'copper_oxidized', 'bronze', 'iron', 'iron_rusty', 'steel', 'steel_dark', 'gold',
  'stone_blocks', 'stone_smooth', 'stone_dark', 'cobble', 'brick_red', 'brick_dark', 'concrete', 'plaster', 'marble', 'tiles_checker', 'slate', 'rock',
  'wood_planks', 'wood_dark', 'wood_panel', 'parquet', 'wood_rough',
  'leather', 'fabric_red', 'fabric_green', 'fabric_dark', 'canvas', 'rubber', 'coal', 'dirt', 'gravel', 'grass', 'hedge', 'glass', 'glass_frosted', 'parchment', 'carpet_red', 'carpet_green', 'water', 'black', 'white', 'skin',
  'glow_lamp', 'glow_aether', 'glow_ember', 'glow_red', 'glow_green', 'glow_gold', 'glow_amber', 'glow_violet',
];

const SURFACES = ['metal', 'wood', 'stone', 'glass', 'cloth', 'dirt', 'water', 'flesh'];
const TEX = 64;

function seamStats(data, N) {
  let inner = 0;
  let count = 0;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N - 1; x++) {
      const a = (y * N + x) * 4;
      inner += Math.abs(data[a] - data[a + 4]) + Math.abs(data[a + 1] - data[a + 5]) + Math.abs(data[a + 2] - data[a + 6]);
      count += 3;
    }
  }
  let innerV = 0;
  let countV = 0;
  for (let y = 0; y < N - 1; y++) {
    for (let x = 0; x < N; x++) {
      const a = (y * N + x) * 4;
      const b = ((y + 1) * N + x) * 4;
      innerV += Math.abs(data[a] - data[b]) + Math.abs(data[a + 1] - data[b + 1]) + Math.abs(data[a + 2] - data[b + 2]);
      countV += 3;
    }
  }
  let edgeH = 0;
  let edgeV = 0;
  for (let k = 0; k < N; k++) {
    const l = (k * N + 0) * 4;
    const r = (k * N + N - 1) * 4;
    edgeH += Math.abs(data[l] - data[r]) + Math.abs(data[l + 1] - data[r + 1]) + Math.abs(data[l + 2] - data[r + 2]);
    const t = (0 * N + k) * 4;
    const b = ((N - 1) * N + k) * 4;
    edgeV += Math.abs(data[t] - data[b]) + Math.abs(data[t + 1] - data[b + 1]) + Math.abs(data[t + 2] - data[b + 2]);
  }
  return { innerH: inner / count, innerV: innerV / countV, edgeH: edgeH / (N * 3), edgeV: edgeV / (N * 3) };
}

function checkTexture(tex, label, srgb) {
  if (!tex || !tex.isTexture) throw new Error(`${label}: нет текстуры`);
  if (tex.wrapS !== THREE.RepeatWrapping || tex.wrapT !== THREE.RepeatWrapping) throw new Error(`${label}: не RepeatWrapping`);
  if (tex.colorSpace !== (srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace)) throw new Error(`${label}: неверный colorSpace`);
  if (!tex.generateMipmaps) throw new Error(`${label}: нет мипмапов`);
  if (tex.anisotropy !== 4) throw new Error(`${label}: anisotropy = ${tex.anisotropy}`);
  const img = tex.image;
  if (!img || !img.data || img.width !== img.height) throw new Error(`${label}: нет данных изображения`);
  if (img.width !== TEX && img.width !== 16) throw new Error(`${label}: неверный размер ${img.width}`);
  if (img.data.length !== img.width * img.height * 4) throw new Error(`${label}: неверная длина данных`);
  return img;
}

export default async function () {
  const prevSettings = G.settings;
  G.settings = { get: (k) => (k === 'texSize' ? TEX : undefined) };

  const lib = new MaterialLibrary();
  let calls = 0;
  let lastFraction = -1;
  const labels = [];
  await lib.init((fraction, label) => {
    calls++;
    if (!(fraction >= 0 && fraction <= 1)) throw new Error(`onProgress: неверная доля ${fraction}`);
    if (fraction < lastFraction) throw new Error('onProgress: доля убывает');
    lastFraction = fraction;
    labels.push(label);
  });
  if (calls < 20) throw new Error(`onProgress вызван ${calls} раз (< 20)`);
  if (lastFraction !== 1) throw new Error('onProgress: финальная доля не 1');

  for (const name of CATALOG) {
    if (!MATERIAL_NAMES.includes(name)) throw new Error(`MATERIAL_NAMES: нет "${name}"`);
    if (!lib.names().includes(name)) throw new Error(`names(): нет "${name}"`);
    if (!lib.has(name)) throw new Error(`has("${name}") = false`);
  }
  if (MATERIAL_NAMES.length !== CATALOG.length) throw new Error(`MATERIAL_NAMES: ${MATERIAL_NAMES.length} вместо ${CATALOG.length}`);

  let opaque = 0;
  let glowing = 0;
  let transparent = 0;
  let worstSeam = 0;
  let worstName = '';
  for (const name of MATERIAL_NAMES) {
    const m = lib.get(name);
    if (!m || !m.isMeshStandardMaterial) throw new Error(`${name}: не MeshStandardMaterial`);
    if (lib.get(name) !== m) throw new Error(`${name}: get не кэширует`);
    if (m.name !== name) throw new Error(`${name}: material.name = ${m.name}`);
    if (!(m.userData.tile > 0)) throw new Error(`${name}: userData.tile = ${m.userData.tile}`);
    if (typeof m.userData.surface !== 'string' || !SURFACES.includes(m.userData.surface)) throw new Error(`${name}: userData.surface = ${m.userData.surface}`);
    if (typeof m.userData.emissive !== 'boolean') throw new Error(`${name}: userData.emissive не boolean`);

    if (m.userData.emissive) {
      glowing++;
      if (!m.emissive || m.emissive.getHex() === 0) throw new Error(`${name}: нет emissive`);
      if (!(m.emissiveIntensity >= 2 && m.emissiveIntensity <= 5)) throw new Error(`${name}: emissiveIntensity = ${m.emissiveIntensity}`);
      if (m.map || m.normalMap || m.roughnessMap || m.metalnessMap) throw new Error(`${name}: у светящегося есть карты`);
      continue;
    }
    if (m.transparent) {
      transparent++;
      if (!(m.opacity >= 0.2 && m.opacity <= 0.75)) throw new Error(`${name}: opacity = ${m.opacity}`);
      if (m.depthWrite !== false) throw new Error(`${name}: depthWrite не false`);
      if (name === 'water' && !(m.roughness <= 0.2)) throw new Error(`${name}: шероховатость ${m.roughness}`);
      if (name.startsWith('glass') && !(m.opacity >= 0.2 && m.opacity <= 0.35)) throw new Error(`${name}: opacity = ${m.opacity}`);
      if (m.normalMap) {
        const nimg = checkTexture(m.normalMap, `${name}.normalMap`, false);
        let bad = 0;
        for (let i = 0; i < nimg.data.length; i += 4) {
          const nx = nimg.data[i] / 127.5 - 1;
          const ny = nimg.data[i + 1] / 127.5 - 1;
          const nz = nimg.data[i + 2] / 127.5 - 1;
          const len = Math.hypot(nx, ny, nz);
          if (Math.abs(len - 1) > 0.06 || nz <= 0) bad++;
        }
        if (bad > 0) throw new Error(`${name}: нормали не единичные (${bad})`);
      }
      continue;
    }

    opaque++;
    const alb = checkTexture(m.map, `${name}.map`, true);
    checkTexture(m.normalMap, `${name}.normalMap`, false);
    if (!m.roughnessMap) throw new Error(`${name}: нет roughnessMap`);
    if (m.roughnessMap !== m.metalnessMap) throw new Error(`${name}: roughnessMap !== metalnessMap`);
    checkTexture(m.roughnessMap, `${name}.orm`, false);

    const s = seamStats(alb.data, alb.width);
    const ratio = Math.max(s.edgeH / (s.innerH + 0.5), s.edgeV / (s.innerV + 0.5));
    if (ratio > worstSeam) {
      worstSeam = ratio;
      worstName = name;
    }
    if (s.edgeH > s.innerH * 1.5 + 1) throw new Error(`${name}: шов по горизонтали ${s.edgeH.toFixed(2)} > ${s.innerH.toFixed(2)}`);
    if (s.edgeV > s.innerV * 1.5 + 1) throw new Error(`${name}: шов по вертикали ${s.edgeV.toFixed(2)} > ${s.innerV.toFixed(2)}`);

    const nimg = m.normalMap.image;
    let bad = 0;
    for (let i = 0; i < nimg.data.length; i += 4) {
      const nx = nimg.data[i] / 127.5 - 1;
      const ny = nimg.data[i + 1] / 127.5 - 1;
      const nz = nimg.data[i + 2] / 127.5 - 1;
      const len = Math.hypot(nx, ny, nz);
      if (Math.abs(len - 1) > 0.06 || nz <= 0) bad++;
    }
    if (bad > 0) throw new Error(`${name}: нормали не единичные (${bad} из ${nimg.data.length / 4})`);
  }

  if (opaque < 40) throw new Error(`непрозрачных материалов: ${opaque}`);
  if (glowing !== 8) throw new Error(`светящихся материалов: ${glowing}`);
  if (transparent < 2) throw new Error(`прозрачных материалов: ${transparent}`);

  const warns = [];
  const prevWarn = console.warn;
  console.warn = (...args) => warns.push(args.join(' '));
  let unknown;
  try {
    unknown = lib.get('no_such_material');
  } finally {
    console.warn = prevWarn;
  }
  if (unknown !== lib.get('iron')) throw new Error('неизвестное имя: не подставлен iron');
  if (warns.length === 0) throw new Error('неизвестное имя: нет console.warn');

  const opts = new MaterialLibrary({ texSize: TEX });
  let calls2 = 0;
  await opts.init(() => calls2++);
  if (calls2 < 20) throw new Error(`onProgress (конструктор) вызван ${calls2} раз`);
  if (opts.get('brass') !== opts.get('brass')) throw new Error('кэш не работает');
  if (opts.size !== TEX) throw new Error(`size = ${opts.size}`);

  lib.dispose();
  if (lib.get('brass') !== lib.get('brass')) throw new Error('после dispose нет кэша');

  G.settings = prevSettings;
  console.log(`materials: ${MATERIAL_NAMES.length} имён | непрозрачных ${opaque}, прозрачных ${transparent}, светящихся ${glowing} | onProgress ${calls} | худший шов ${worstSeam.toFixed(2)} (${worstName})`);
}
