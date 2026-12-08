import * as THREE from 'three';
import { G } from '../../src/core/globals.js';
import { Particles } from '../../src/gfx/particles.js';
import { Effects } from '../../src/gfx/effects.js';

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function checkFinite(arr, name) {
  for (let i = 0; i < arr.length; i++) {
    if (!Number.isFinite(arr[i])) throw new Error(`нечисло в ${name} [${i}] = ${arr[i]}`);
  }
}

function countObjects(scene) {
  let n = 0;
  scene.traverse(() => n++);
  return n;
}

const KINDS = ['soft', 'smoke', 'spark', 'ember', 'dust', 'steam', 'debris'];
const SURFACES = ['metal', 'wood', 'stone', 'glass', 'cloth', 'dirt', 'water', 'flesh'];

export default function () {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(70, 16 / 9, 0.1, 400);
  camera.position.set(0, 1.6, 6);
  camera.updateMatrixWorld();

  const p = new Particles(scene, 3000);
  assert(scene.children.length === 2, 'Particles: ожидалось 2 объекта в сцене, получено ' + scene.children.length);
  for (const o of scene.children) {
    assert(o.isPoints, 'Particles: объект не THREE.Points');
    assert(o.material && o.material.isShaderMaterial, 'Particles: нет ShaderMaterial');
    assert(o.material.transparent === true && o.material.depthWrite === false, 'Particles: материал должен быть прозрачным без depthWrite');
    assert(/precision highp float/.test(o.material.vertexShader), 'Particles: нет precision highp в вершинном шейдере');
    assert(/precision highp float/.test(o.material.fragmentShader), 'Particles: нет precision highp во фрагментном шейдере');
    assert(!/attribute vec3 position/.test(o.material.vertexShader), 'Particles: повторное объявление position');
    assert(!/attribute vec2 uv/.test(o.material.vertexShader), 'Particles: повторное объявление uv');
    for (const name of ['position', 'aColorA', 'aColorB', 'aParams', 'aMisc']) {
      assert(o.geometry.attributes[name], 'Particles: нет атрибута ' + name);
    }
  }
  const blends = scene.children.map((o) => o.material.blending).sort((a, b) => a - b);
  assert(blends.includes(THREE.AdditiveBlending) && blends.includes(THREE.NormalBlending), 'Particles: нужны аддитивный и обычный слои');

  assert(p.activeCount === 0, 'activeCount должен быть 0 на старте');
  const base = { pos: [0, 1, 0], count: 20, life: [0.4, 1.2], size: [0.1, 0.4], speed: [1, 4], dir: [0, 1, 0], spread: 0.5, gravity: 2, drag: 1, color: [0xffffff, 0xff8030], alpha: [0.9, 0] };
  for (const kind of KINDS) p.emit({ ...base, kind });
  for (const kind of KINDS) p.emit({ ...base, kind, pos: new THREE.Vector3(1, 2, 3), dir: new THREE.Vector3(0, 0, -1), life: 0.8, size: 0.3, speed: 2, alpha: 1, color: 0xffaa55 });
  p.emit({ pos: [0, 1, 0] });
  p.emit({ pos: [0, 1, 0], kind: 'nope' });
  const afterEmit = p.activeCount;
  assert(afterEmit > 0, 'activeCount должен вырасти после emit');

  let peak = afterEmit;
  let growFrames = 0;
  for (let f = 0; f < 200; f++) {
    if (f < 10) {
      p.steam([0, 0.5, 0], [0, 1, 0], 1);
      p.smoke([0, 0.5, 0], 1);
      p.sparks([0, 1, 0], [0, 1, 0], 8);
      p.embers([0, 1, 0], 1);
      p.dust([0, 0.2, 0], 1);
      p.splash([0, 0.2, 0], 1);
      p.sparks([0, 1, 0], 6);
      p.dust([0, 0.2, 0], [0, 1, 0], 1);
    }
    p.update(1 / 60, camera);
    if (p.activeCount > peak) {
      peak = p.activeCount;
      growFrames++;
    }
    if (f === 100) {
      for (const o of scene.children) {
        for (const name of Object.keys(o.geometry.attributes)) checkFinite(o.geometry.attributes[name].array, name);
      }
    }
  }
  assert(growFrames > 0, 'activeCount должен расти в первых кадрах');
  assert(peak >= afterEmit, 'пик activeCount меньше стартового значения');
  assert(p.activeCount === 0, 'activeCount должен упасть до 0, получено ' + p.activeCount);
  for (const o of scene.children) {
    for (const name of Object.keys(o.geometry.attributes)) checkFinite(o.geometry.attributes[name].array, name);
    assert(o.visible === false, 'Points без частиц должен быть скрыт');
  }

  p.update(0, camera);
  p.update(NaN, camera);
  p.update(5, camera);
  assert(p.activeCount === 0, 'после нулевого и огромного dt частиц быть не должно');

  const full = { pos: [0, 1, 0], count: 200, life: [1, 1], size: [0.1, 0.2], speed: [1, 2], dir: [0, 1, 0], spread: 0.5, gravity: 0, drag: 0, color: [0xffffff, 0xff0000], alpha: [1, 0], kind: 'soft' };
  p.clear();
  assert(p.activeCount === 0, 'clear() должен обнулить activeCount');
  p.setDensity(1);
  p.emit(full);
  const n1 = p.activeCount;
  p.clear();
  p.setDensity(0.5);
  p.emit(full);
  const n2 = p.activeCount;
  p.clear();
  p.setDensity(0);
  p.emit(full);
  const n3 = p.activeCount;
  p.setDensity(1);
  assert(n1 === 200, 'плотность 1: ожидалось 200 частиц, получено ' + n1);
  assert(Math.abs(n2 - n1 / 2) <= n1 * 0.1, 'плотность 0.5: ожидалось ~' + n1 / 2 + ', получено ' + n2);
  assert(n3 === 0, 'плотность 0: частиц быть не должно');

  p.emit({ ...full, count: 5000, kind: 'smoke' });
  const over = p.activeCount;
  assert(over > 0 && over <= 3000, 'переполнение буфера не обработано: ' + over);
  p.update(1 / 60, camera);
  p.clear();
  assert(p.activeCount === 0, 'clear() после переполнения должен обнулить');

  let shakes = 0;
  const off = G.bus.on('fx:shake', () => shakes++);
  const lights = {
    adds: 0,
    removes: 0,
    count: 0,
    add(desc) {
      this.adds++;
      return {
        set() {},
        remove: () => {
          lights.removes++;
        },
      };
    },
    clear() {},
    update() {},
  };
  const fx = new Effects(scene, p, lights);
  const objects0 = countObjects(scene);
  const mats = G.mats;
  for (let k = 0; k < 25; k++) {
    fx.tracer([0, 1.5, 0], [6, 1.2, -8]);
    fx.tracer(new THREE.Vector3(0, 1.5, 0), new THREE.Vector3(2, 1.5, -3), 0x9fe8ff, 0.03);
    for (const s of SURFACES) fx.impact([1, 1, 1], [0, 1, 0], s);
    fx.impact([1, 1, 1], [0, 0, 0], 'unknown');
    fx.muzzleFlash([0, 1.5, 0], [0, 0, -1], 1.2);
    fx.explosion([3, 0.5, -4], 4);
    fx.explosion([3, 0.5, -4], 0);
    fx.steamBurst([0, 0, 0], [0, 1, 0], 2);
    fx.lightning([0, 2, 0], [5, 1, -6]);
    fx.lightning([0, 2, 0], [0, 2, 0]);
    fx.beam([0, 1, 0], [8, 1, -2], 0x5fe8ff, 0.08);
    fx.beam([0, 1, 0], [8, 1, -2]);
    fx.debris([0, 0.5, 0], 10, 'iron');
    fx.debris([0, 0.5, 0], 500, 'brass');
    fx.debris([0, 0.5, 0]);
    fx.lightFlash([0, 1, 0], 0xffffff, 50, 0.1);
    fx.lightFlash([0, 1, 0]);
    fx.shake(0.4, 0.25);
    fx.update(1 / 60);
    if (k === 5) {
      G.mats = { get: () => new THREE.MeshStandardMaterial({ color: 0x886644 }) };
      fx.debris([0, 0.5, 0], 4, 'wood_rough');
      G.mats = mats;
    }
    if (k === 10) {
      G.physics = { raycast: () => ({ dist: 1, point: [0, 0, 0], normal: [0, 1, 0] }) };
      fx.debris([0, 1, 0], 6, 'iron');
      G.physics = null;
    }
    if (k === 15) {
      G.physics = {
        raycast: () => {
          throw new Error('physics недоступен');
        },
      };
      fx.debris([0, 1, 0], 3, 'iron');
      G.physics = null;
    }
  }
  assert(shakes === 25, 'fx:shake должен приходить на каждый вызов shake, получено ' + shakes);
  assert(lights.adds > 0, 'lightFlash не обращался к пулу света');
  const objects1 = countObjects(scene);
  assert(objects1 === objects0, 'число объектов в сцене изменилось: ' + objects0 + ' → ' + objects1);
  assert(objects1 < 220, 'слишком много объектов в сцене: ' + objects1);

  for (let f = 0; f < 220; f++) fx.update(1 / 60);
  assert(lights.removes === lights.adds, 'не все вспышки света освобождены: ' + lights.removes + ' из ' + lights.adds);
  assert(fx.lines.n === 0, 'линии не освободились: ' + fx.lines.n);
  assert(fx.debrisPool.n === 0, 'обломки не освободились: ' + fx.debrisPool.n);
  let visibleSprites = 0;
  for (const it of fx.sprites.items) if (it.sp.visible) visibleSprites++;
  assert(visibleSprites === 0, 'спрайты не освободились: ' + visibleSprites);

  fx.clear();
  fx.update(1 / 60);
  fx.tracer([0, 1, 0], [1, 1, 1]);
  fx.explosion([0, 0, 0], 2);
  fx.update(1 / 60);
  fx.clear();
  assert(countObjects(scene) === objects0, 'после clear() и повторного использования число объектов изменилось');
  assert(scene.children.length === 2 + 2 + 12 + 80, 'неожиданное число прямых потомков сцены: ' + scene.children.length);

  const fxNoLights = new Effects(scene, null, null);
  fxNoLights.tracer([0, 1, 0], [1, 1, 1]);
  fxNoLights.impact([0, 1, 0], [0, 1, 0], 'metal');
  fxNoLights.muzzleFlash([0, 1, 0], [0, 0, -1]);
  fxNoLights.explosion([0, 1, 0]);
  fxNoLights.steamBurst([0, 1, 0], [0, 1, 0]);
  fxNoLights.lightning([0, 1, 0], [1, 1, 1]);
  fxNoLights.beam([0, 1, 0], [1, 1, 1], 0xffffff, 0.1);
  fxNoLights.debris([0, 1, 0], 4, 'iron');
  fxNoLights.lightFlash([0, 1, 0], 0xffffff, 10, 0.1);
  fxNoLights.update(1 / 60);
  fxNoLights.clear();
  fxNoLights.dispose();

  fx.dispose();
  p.dispose();
  off();
  assert(countObjects(scene) === 1, 'dispose() должен убрать объекты из сцены, осталось ' + (countObjects(scene) - 1));

  console.log('particles: peak =', peak, '| density 1/0.5/0 =', n1, n2, n3, '| scene objects =', objects0, '| flashes =', lights.adds);
}
