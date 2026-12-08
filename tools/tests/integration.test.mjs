import * as THREE from 'three';
import { Game } from '../../src/core/engine.js';
import { G, bus, EV } from '../../src/core/globals.js';

function assert(c, msg) {
  if (!c) throw new Error('assert: ' + msg);
}

export default async function () {
  const game = new Game(document.createElement('canvas'), { headless: true });
  await game.boot();
  assert(G.state === 'menu', 'меню после загрузки: ' + G.state);
  assert(G.mats.names().length >= 50, 'материалы: ' + G.mats.names().length);
  await game.startLevel('testlevel');
  assert(G.state === 'playing', 'уровень загружен: ' + G.state);
  assert(G.physics.count > 10, 'коллайдеры: ' + G.physics.count);
  assert(G.level.nav && G.level.nav.nx > 5, 'навигационная сетка построена');
  const nav = G.level.nav;
  const path = nav.findPath(new THREE.Vector3(0, 0, 3), new THREE.Vector3(0, 0, -6));
  assert(path && path.length > 1, 'путь найден: ' + (path && path.length));
  const p = G.player;
  const z0 = p.pos.z;
  G.input.setVirtualMove(0, 1);
  for (let i = 0; i < 90; i++) game.frame(1 / 60);
  G.input.setVirtualMove(0, 0);
  assert(p.pos.z < z0 - 2, 'игрок идёт вперёд: ' + p.pos.z.toFixed(2) + ' → ' + z0);
  assert(Math.abs(p.pos.y) < 0.3 && p.onGround, 'стоит на полу: y=' + p.pos.y.toFixed(3));
  G.input.tapVirtual('jump');
  game.frame(1 / 60);
  for (let i = 0; i < 8; i++) game.frame(1 / 60);
  assert(!p.onGround && p.pos.y > 0.2, 'прыжок: y=' + p.pos.y.toFixed(2));
  for (let i = 0; i < 80; i++) game.frame(1 / 60);
  assert(p.onGround, 'приземлился');
  const hp0 = p.health;
  p.damage(20, p.pos.clone().add(new THREE.Vector3(3, 0, 0)));
  assert(p.health === hp0 - 20, 'урон');
  G.story.give('wpn_rivet', 1);
  assert(G.weapons.current === 'wpn_rivet', 'оружие выдано');
  for (let i = 0; i < 30; i++) game.frame(1 / 60);
  const mag0 = G.weapons.mags.rivets;
  G.input.tapVirtual('fire');
  game.frame(1 / 60);
  assert(G.weapons.mags.rivets === mag0 - 1, 'выстрел');
  for (let i = 0; i < 40; i++) game.frame(1 / 60);
  G.input.tapVirtual('reload');
  for (let i = 0; i < 120; i++) game.frame(1 / 60);
  assert(G.weapons.mags.rivets === mag0, 'перезарядка');
  const e = G.level.spawnEnemy('guard', { x: 0, y: 0, z: -2, yaw: 0 });
  const h0 = e.hp;
  G.enemies.damage(e, 30, e.pos.clone(), new THREE.Vector3(0, 0, -1));
  assert(e.hp === h0 - 30, 'урон врагу');
  G.input.setVirtualMove(0, 1);
  for (let i = 0; i < 240; i++) game.frame(1 / 60);
  G.input.setVirtualMove(0, 0);
  assert(e.alerted, 'враг заметил игрока');
  G.enemies.killAll();
  assert(G.enemies.list.length === 0, 'враги уничтожены');
  for (const t of ['drone', 'hound', 'heavy', 'sentry', 'boss_volfart']) {
    const en = G.level.spawnEnemy(t, { x: 2, y: 0, z: -3 });
    for (let i = 0; i < 60; i++) game.frame(1 / 60);
    assert(en.group && en.group.children.length > 0, 'модель врага ' + t);
    G.enemies.killAll();
  }
  G.input.tapVirtual('interact');
  game.frame(1 / 60);
  G.story.setFlag('test_flag');
  assert(G.story.flag('test_flag'), 'флаг');
  const snap = game.snapshot();
  G.story.reset();
  game.restore(snap);
  assert(G.story.flag('test_flag'), 'сохранение/восстановление');
  game.pause();
  assert(G.state === 'paused', 'пауза');
  game.resume();
  assert(G.state === 'playing', 'продолжить');
  let dead = false;
  bus.on(EV.PLAYER_DEAD, () => (dead = true));
  p.damage(9999, null);
  game.frame(1 / 60);
  assert(dead && G.state === 'dead', 'смерть');
  console.log('integration: ок | коллайдеров', G.physics.count, '| материалов', G.mats.names().length, '| путь', path.length, '| врагов проверено 6');
}
