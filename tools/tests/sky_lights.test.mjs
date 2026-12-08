
import * as THREE from 'three';
import { LightPool } from '../../src/gfx/lights.js';
import {
  Sky,
  SKY_PRESETS,
  SKY_DOME_VERTEX,
  SKY_DOME_FRAGMENT,
  SKYLINE_VERTEX,
  SKYLINE_FRAGMENT,
} from '../../src/gfx/sky.js';
import { PostFX, FINAL_FRAGMENT, FINAL_VERTEX, FINAL_UNIFORM_NAMES } from '../../src/gfx/postfx.js';

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function countPointLights(scene) {
  let n = 0;
  scene.traverse((o) => {
    if (o.isPointLight) n++;
  });
  return n;
}

const GLSL_KEYWORDS = new Set(['if', 'for', 'while', 'return', 'switch', 'else', 'do']);
const GLSL_TYPES = new Set(['float', 'vec2', 'vec3', 'vec4', 'int', 'bool', 'mat2', 'mat3', 'mat4', 'sampler2D', 'samplerCube', 'void']);
const GLSL_BUILTINS = new Set([
  'mix', 'clamp', 'smoothstep', 'step', 'pow', 'exp', 'log', 'log2', 'sqrt', 'inversesqrt', 'abs', 'min', 'max',
  'floor', 'ceil', 'fract', 'round', 'trunc', 'sign', 'mod', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan',
  'dot', 'cross', 'length', 'distance', 'normalize', 'reflect', 'refract', 'faceforward',
  'texture2D', 'texture', 'textureLod', 'textureSize', 'texelFetch',
  'fwidth', 'dFdx', 'dFdy', 'radians', 'degrees', 'transpose', 'inverse', 'determinant', 'any', 'all', 'not',
]);

function stripComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/.*$/gm, ' ');
}

function lintGlsl(src, name) {
  const code = stripComments(src);
  let depth = 0;
  for (const ch of code) {
    if (ch === '{') depth++;
    else if (ch === '}') depth--;
    if (depth < 0) throw new Error(`${name}: лишняя закрывающая скобка`);
  }
  if (depth !== 0) throw new Error(`${name}: незакрытые скобки`);
  let parens = 0;
  for (const ch of code) {
    if (ch === '(') parens++;
    else if (ch === ')') parens--;
    if (parens < 0) throw new Error(`${name}: лишняя закрывающая круглая скобка`);
  }
  if (parens !== 0) throw new Error(`${name}: незакрытые круглые скобки`);
  if (!/\bvoid\s+main\s*\(\s*\)/.test(code)) throw new Error(`${name}: нет void main()`);
  const declared = new Set();
  for (const m of code.matchAll(/\b(?:float|vec2|vec3|vec4|int|bool|mat2|mat3|mat4|sampler2D|void)\s+([A-Za-z_][A-Za-z0-9_]*)/g)) declared.add(m[1]);
  const called = new Set();
  for (const m of code.matchAll(/\b([A-Za-z_][A-Za-z0-9_]*)\s*\(/g)) called.add(m[1]);
  for (const fn of called) {
    if (declared.has(fn) || GLSL_BUILTINS.has(fn) || GLSL_TYPES.has(fn) || GLSL_KEYWORDS.has(fn)) continue;
    throw new Error(`${name}: неизвестный вызов "${fn}"`);
  }
  if (/gl_FragColor/.test(code)) {
    if (!/\bgl_FragColor\s*=/.test(code)) throw new Error(`${name}: gl_FragColor не присваивается`);
  }
  return code;
}

function declaredVaryings(src) {
  const out = new Map();
  for (const m of stripComments(src).matchAll(/\bvarying\s+(\w+)\s+(\w+)\s*;/g)) out.set(m[2], m[1]);
  return out;
}

function checkVaryings(vertex, fragment, name) {
  const v = declaredVaryings(vertex);
  const f = declaredVaryings(fragment);
  for (const [k, type] of f) {
    if (!v.has(k)) throw new Error(`${name}: varying ${k} не объявлен в вершинном шейдере`);
    if (v.get(k) !== type) throw new Error(`${name}: varying ${k} — разные типы`);
  }
  for (const [k] of v) {
    if (!f.has(k)) throw new Error(`${name}: varying ${k} не объявлен во фрагментном шейдере`);
  }
}

function testLightPool() {
  const scene = new THREE.Scene();
  const pool = new LightPool(scene, 6);
  assert(pool.count === 6, 'LightPool: count должен быть 6');
  assert(countPointLights(scene) === 6, 'LightPool: в сцене должно быть ровно 6 PointLight');
  assert(pool.lights.length === 6, 'LightPool: lights.length');

  const cam = new THREE.Vector3(0, 1.6, 0);
  const handles = [];
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const r = 4 + (i % 5) * 5;
    handles.push(
      pool.add({
        x: Math.cos(a) * r,
        y: 2.2,
        z: Math.sin(a) * r,
        color: 0xffc878,
        intensity: 30 + i,
        distance: 12,
        flicker: i % 4 === 0 ? 1 : 0,
        priority: 1,
      }),
    );
  }
  assert(pool.sources.length === 20, 'LightPool: должно быть 20 источников');

  pool.update(1 / 60, cam);
  assert(pool.activeCount === 6, `LightPool: назначено ${pool.activeCount}, ожидалось 6`);
  assert(countPointLights(scene) === 6, 'LightPool: число PointLight не должно расти');

  const prev = pool.lights.map((l) => l.intensity);
  const prevSrc = pool.slots.map((s) => s.src);
  let maxStep = 0;
  let switches = 0;
  const runFrames = (frames, camPos) => {
    for (let f = 0; f < frames; f++) {
      pool.update(1 / 60, camPos);
      for (let i = 0; i < pool.slots.length; i++) {
        const cur = pool.lights[i].intensity;
        const step = Math.abs(cur - prev[i]);
        if (step > maxStep) maxStep = step;
        const sl = pool.slots[i];
        if (sl.src !== prevSrc[i]) {
          if (prevSrc[i] !== null) {
            switches++;
            if (prev[i] > 0.03 * 49 + 0.5) throw new Error(`LightPool: скачок яркости при смене источника (${prev[i]})`);
          }
          prevSrc[i] = sl.src;
        }
        prev[i] = cur;
      }
    }
  };

  runFrames(90, cam);
  assert(switches === 0, 'LightPool: при неподвижной камере источники не должны меняться');
  let lit = 0;
  for (const l of pool.lights) if (l.intensity > 0.5) lit++;
  assert(lit === 6, `LightPool: должно гореть 6 источников, горит ${lit}`);

  const farCam = new THREE.Vector3(60, 3, -45);
  runFrames(120, farCam);
  assert(switches > 0, 'LightPool: при перемещении камеры должны быть перестановки');
  assert(maxStep < 0.5 * 49, `LightPool: слишком резкое изменение яркости за кадр (${maxStep})`);
  assert(pool.activeCount === 6, 'LightPool: после перестановки снова 6 источников');
  assert(countPointLights(scene) === 6, 'LightPool: число PointLight не должно меняться');

  handles[0].remove();
  handles[1].remove();
  assert(pool.sources.length === 18, 'LightPool: remove должен убрать источник');
  handles[0].remove();
  assert(pool.sources.length === 18, 'LightPool: повторный remove не должен ломать пул');
  pool.update(1 / 60, farCam);
  assert(pool.activeCount === 6, 'LightPool: после remove должно быть назначено 6');

  const before = pool.slots.findIndex((s) => s.src !== null);
  const moved = pool.slots[before].src;
  const handle = handles.find((h) => pool.sources.includes(h.source));
  assert(handle === undefined, 'LightPool: handle не должен раскрывать источник');

  handles[5].set({ intensity: 0 });
  pool.update(1 / 60, farCam);
  const disabled = pool.sources.find((s) => s.intensity === 0);
  assert(disabled && disabled.slot === -1, 'LightPool: источник с нулевой яркостью должен быть снят');
  handles[5].set({ intensity: 45, x: 1, y: 2, z: 3 });
  void moved;

  pool.clear();
  assert(pool.sources.length === 0, 'LightPool: clear должен убрать все источники');
  assert(pool.activeCount === 0, 'LightPool: после clear не должно быть назначенных источников');
  runFrames(90, cam);
  for (const l of pool.lights) assert(l.intensity === 0, 'LightPool: после clear яркость должна упасть до 0');
  assert(countPointLights(scene) === 6, 'LightPool: clear не должен удалять PointLight');

  handles[9].remove();
  pool.add({ x: 2, y: 2, z: 2, intensity: 40, distance: 10 });
  pool.update(1 / 60, cam);
  assert(pool.activeCount === 1, 'LightPool: после clear можно снова добавлять источники');

  pool.setCount(4);
  assert(pool.count === 4, 'LightPool: setCount(4)');
  assert(countPointLights(scene) === 4, 'LightPool: setCount(4) — 4 PointLight в сцене');
  pool.setCount(8);
  assert(pool.count === 8, 'LightPool: setCount(8)');
  assert(countPointLights(scene) === 8, 'LightPool: setCount(8) — 8 PointLight в сцене');
  for (let i = 0; i < 8; i++) pool.add({ x: i * 3, y: 2, z: -i * 2, intensity: 20 + i });
  for (let f = 0; f < 60; f++) pool.update(1 / 60, cam);
  assert(pool.activeCount === 8, 'LightPool: 8 источников при count 8');
  pool.setCount(0);
  assert(pool.count === 0 && countPointLights(scene) === 0, 'LightPool: setCount(0)');
  pool.update(1 / 60, cam);
  pool.dispose();

  const fscene = new THREE.Scene();
  const fpool = new LightPool(fscene, 1);
  fpool.add({ x: 0, y: 2, z: 0, intensity: 50, distance: 10, flicker: 1 });
  const fcam = new THREE.Vector3(0, 1.6, 0);
  let min = Infinity;
  let max = 0;
  for (let f = 0; f < 240; f++) {
    fpool.update(1 / 60, fcam);
    const v = fpool.lights[0].intensity;
    if (v < min) min = v;
    if (v > max) max = v;
  }
  assert(min >= 0.35 * 50, `LightPool: мерцание слишком сильное (min ${min})`);
  assert(max <= 50 + 1e-4, `LightPool: мерцание не должно превышать базовую яркость (max ${max})`);
  assert(max - min > 0.05 * 50, 'LightPool: мерцание должно менять яркость');
  const stable = new THREE.Scene();
  const spool = new LightPool(stable, 1);
  spool.add({ x: 0, y: 2, z: 0, intensity: 50, flicker: 0 });
  for (let f = 0; f < 60; f++) spool.update(1 / 60, new THREE.Vector3(0, 1.6, 0));
  assert(Math.abs(spool.lights[0].intensity - 50) < 1e-4, 'LightPool: без мерцания яркость постоянна');
  console.log(`lights: 6 из 20, перестановок ${switches}, макс. шаг ${maxStep.toFixed(2)}, мерцание ${(min / 50).toFixed(2)}..${(max / 50).toFixed(2)}`);
}

function testSky() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(70, 16 / 9, 0.1, 400);
  camera.position.set(3, 2, -4);
  const sky = new Sky(null, scene);

  assert(scene.fog && scene.fog.isFogExp2, 'Sky: scene.fog должен быть FogExp2');
  assert(sky.hemi && sky.hemi.parent === scene, 'Sky: HemisphereLight должен быть в сцене');
  assert(sky.sunLight && sky.sunLight.parent === scene, 'Sky: DirectionalLight должен быть в сцене');
  assert(sky.dome.parent === sky.group && sky.group.parent === scene, 'Sky: купол должен быть в сцене');
  assert(sky.dome.material.side === THREE.BackSide, 'Sky: купол должен быть BackSide');
  assert(sky.dome.material.depthWrite === false, 'Sky: купол не должен писать глубину');
  assert(sky.dome.renderOrder === -1000, 'Sky: renderOrder купола');
  assert(sky.dome.geometry.type === 'SphereGeometry', 'Sky: купол — SphereGeometry');
  assert(sky.dome.material.isShaderMaterial && !sky.dome.material.isRawShaderMaterial, 'Sky: ShaderMaterial');
  assert(sky.skyline.geometry.attributes.aData, 'Sky: у силуэтов должен быть атрибут aData');
  assert(sky.airships.length >= 2 && sky.airships.length <= 3, 'Sky: 2–3 дирижабля');

  const required = ['sunset_amber', 'overcast_industrial', 'night_garden', 'storm', 'underground', 'golden', 'interior_warm', 'interior_cold'];
  for (const name of required) assert(SKY_PRESETS.includes(name), `Sky: пресет ${name} отсутствует в SKY_PRESETS`);
  assert(SKY_PRESETS.length === 8, 'Sky: 8 пресетов');

  for (const name of SKY_PRESETS) {
    sky.setEnvironment({ preset: name });
    assert(scene.fog.isFogExp2, `Sky(${name}): fog`);
    assert(scene.fog.density >= 0 && Number.isFinite(scene.fog.density), `Sky(${name}): плотность тумана`);
    const len = sky.sunDirection.length();
    assert(Math.abs(len - 1) < 1e-5, `Sky(${name}): sunDirection не единичный (${len})`);
    assert(sky.hemi.parent === scene && sky.sunLight.parent === scene, `Sky(${name}): свет в сцене`);
    const indoor = name.startsWith('interior') || name === 'underground';
    assert(sky.dome.visible === !indoor, `Sky(${name}): купол должен быть ${indoor ? 'скрыт' : 'виден'}`);
    if (indoor) assert(scene.background && scene.background.isColor, `Sky(${name}): фон — цвет тумана`);
    sky.update(1 / 60, camera);
    sky.update(0, camera);
    for (const [key, u] of Object.entries(sky.uniforms)) {
      const v = u.value;
      if (typeof v === 'number') assert(Number.isFinite(v), `Sky(${name}): uniform ${key} не число`);
      else if (v && v.isColor) assert(Number.isFinite(v.r + v.g + v.b), `Sky(${name}): uniform ${key} не цвет`);
      else if (v && v.isVector3) assert(Number.isFinite(v.length()), `Sky(${name}): uniform ${key} не вектор`);
      else if (v && v.isVector2) assert(Number.isFinite(v.x + v.y), `Sky(${name}): uniform ${key} не вектор`);
    }
  }

  sky.setEnvironment({ preset: 'sunset_amber' });
  sky.update(1 / 60, camera);
  const camWorld = new THREE.Vector3();
  camera.getWorldPosition(camWorld);
  assert(sky.group.position.distanceTo(camWorld) < 1e-6, 'Sky: купол должен следовать за камерой');
  assert(sky.dome.visible && sky.skyline.visible, 'Sky: уличный пресет — купол и силуэты видимы');
  assert(sky.airships.every((a) => a.visible), 'Sky: дирижабли видимы на улице');

  sky.setEnvironment({
    preset: 'sunset_amber',
    fogColor: 0x112233,
    fogDensity: 0.05,
    ambient: 0.5,
    exposure: 1.4,
    sunDir: [0, 1, 0],
    sunColor: 0xffffff,
    sunIntensity: 2,
    skyColor: 0xabcdef,
    groundColor: 0x123456,
    skyline: false,
    clouds: 0.2,
    stars: 0.9,
  });
  assert(scene.fog.color.getHex() === 0x112233, 'Sky: fogColor из env');
  assert(Math.abs(scene.fog.density - 0.05) < 1e-9, 'Sky: fogDensity из env');
  assert(sky.sunDirection.y > 0.999, 'Sky: sunDir из env');
  assert(sky.sunLight.intensity === 2, 'Sky: sunIntensity из env');
  assert(sky.sunLight.color.getHex() === 0xffffff, 'Sky: sunColor из env');
  assert(sky.hemi.color.getHex() === 0xabcdef, 'Sky: skyColor из env');
  assert(sky.hemi.groundColor.getHex() === 0x123456, 'Sky: groundColor из env');
  assert(sky.exposure === 1.4, 'Sky: exposure из env');
  assert(sky.skyline.visible === false, 'Sky: skyline=false из env');
  assert(Math.abs(sky.uniforms.uClouds.value - 0.2) < 1e-9, 'Sky: clouds из env');
  assert(Math.abs(sky.uniforms.uStars.value - 0.9) < 1e-9, 'Sky: stars из env');
  assert(sky.bakeEnvironment() === false, 'Sky: bakeEnvironment без renderer возвращает false');

  sky.setEnvironment({ preset: 'no_such_preset' });
  assert(sky.preset === 'sunset_amber', 'Sky: неизвестный пресет — запасной');
  sky.setEnvironment(null);
  assert(scene.fog.isFogExp2, 'Sky: setEnvironment(null) не должен ломать сцену');

  const moved = new THREE.Vector3(10, 5, 10);
  camera.position.copy(moved);
  const before = sky.airships[0].position.clone();
  sky.update(0.5, camera);
  assert(sky.group.position.distanceTo(moved) < 1e-6, 'Sky: купол следует за камерой после update');
  assert(before.distanceTo(sky.airships[0].position) > 1e-4, 'Sky: дирижабли должны двигаться');

  sky.dispose();
  assert(sky.group.parent === null, 'Sky: dispose убирает группу из сцены');

  lintGlsl(SKY_DOME_VERTEX, 'SKY_DOME_VERTEX');
  lintGlsl(SKY_DOME_FRAGMENT, 'SKY_DOME_FRAGMENT');
  lintGlsl(SKYLINE_VERTEX, 'SKYLINE_VERTEX');
  lintGlsl(SKYLINE_FRAGMENT, 'SKYLINE_FRAGMENT');
  checkVaryings(SKY_DOME_VERTEX, SKY_DOME_FRAGMENT, 'dome');
  checkVaryings(SKYLINE_VERTEX, SKYLINE_FRAGMENT, 'skyline');
  for (const u of ['uZenith', 'uHorizon', 'uGround', 'uSunDir', 'uSunColor', 'uClouds', 'uStars', 'uTime', 'uSeaAmount']) {
    assert(SKY_DOME_FRAGMENT.includes(`uniform`) && SKY_DOME_FRAGMENT.includes(u), `Sky: uniform ${u} не объявлен в шейдере купола`);
  }
  console.log(`sky: пресетов ${SKY_PRESETS.length}, вершин силуэтов ${sky.skyline.geometry.attributes.position.count}`);
}

function testPostFX() {
  const required = ['uDamage', 'uLowHealth', 'uFade', 'uFlash', 'uTimeWarp', 'uSaturation', 'uTime', 'uVignette', 'uGrain', 'uChroma'];
  for (const name of required) {
    assert(new RegExp(`uniform\\s+\\w+\\s+${name}\\s*;`).test(FINAL_FRAGMENT), `PostFX: uniform ${name} отсутствует в FINAL_FRAGMENT`);
  }
  assert(/uniform\s+vec3\s+uFlash\s*;/.test(FINAL_FRAGMENT), 'PostFX: uFlash должен быть vec3');
  assert(/uniform\s+sampler2D\s+tDiffuse\s*;/.test(FINAL_FRAGMENT), 'PostFX: tDiffuse');
  assert(/varying\s+vec2\s+vUv\s*;/.test(FINAL_FRAGMENT), 'PostFX: vUv');
  const declared = [...FINAL_FRAGMENT.matchAll(/uniform\s+\w+\s+(\w+)\s*;/g)].map((m) => m[1]);
  for (const name of declared) assert(FINAL_UNIFORM_NAMES.includes(name), `PostFX: uniform ${name} не описан в FINAL_UNIFORM_NAMES`);
  for (const name of FINAL_UNIFORM_NAMES) assert(declared.includes(name), `PostFX: ${name} не объявлен в шейдере`);
  assert(/gl_FragColor\s*=/.test(FINAL_FRAGMENT), 'PostFX: запись в gl_FragColor');
  for (const effect of ['smoothstep', 'hash21', 'uVignette', 'uGrain', 'uChroma']) {
    assert(FINAL_FRAGMENT.includes(effect), `PostFX: в шейдере нет ${effect}`);
  }

  lintGlsl(FINAL_VERTEX, 'FINAL_VERTEX');
  lintGlsl(FINAL_FRAGMENT, 'FINAL_FRAGMENT');
  checkVaryings(FINAL_VERTEX, FINAL_FRAGMENT, 'final');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(70, 16 / 9, 0.1, 400);
  const fx = new PostFX(null, scene, camera);
  assert(fx.enabled === false, 'PostFX: без renderer цепочка не создаётся');
  fx.setDamage(0.5);
  fx.setLowHealth(0.25);
  fx.setFade(0.75);
  fx.setFlash(0xff0000, 0.5);
  fx.setTimeWarp(0.4);
  fx.setSaturation(1.5);
  fx.setSize(1280, 720);
  fx.setQuality({ bloom: false, grain: 0.2, vignette: 0.4, chroma: 0.002, aa: true });
  fx.render(1 / 60);
  const u = fx.uniforms;
  assert(u.uDamage.value === 0.5 && u.uLowHealth.value === 0.25 && u.uFade.value === 0.75, 'PostFX: сеттеры');
  assert(u.uTimeWarp.value === 0.4 && u.uSaturation.value === 1.5, 'PostFX: сеттеры 2');
  assert(u.uFlash.value.x > 0.4 && u.uFlash.value.y === 0 && u.uFlash.value.z === 0, 'PostFX: setFlash');
  assert(Math.abs(u.uAspect.value - 1280 / 720) < 1e-6, 'PostFX: setSize обновляет uAspect');
  assert(u.uGrain.value === 0.2 && u.uVignette.value === 0.4 && u.uChroma.value === 0.002, 'PostFX: setQuality');
  fx.setFlash(0xffffff, 2);
  assert(u.uFlash.value.x === 1, 'PostFX: setFlash ограничен 0..1');
  fx.dispose();
  console.log(`postfx: uniform'ов ${declared.length}, шейдер ${FINAL_FRAGMENT.length} символов`);
}

export default function () {
  testLightPool();
  testSky();
  testPostFX();
}
