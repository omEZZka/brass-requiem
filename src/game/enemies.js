import * as THREE from 'three';
export const ENEMY_TYPES = { guard: { name: 'Страж', hp: 70 }, drone: { name: 'Стрекоза', hp: 35 }, hound: { name: 'Гончая', hp: 45 }, heavy: { name: 'Молотобоец', hp: 320 }, sentry: { name: 'Турель', hp: 90 }, boss_volfart: { name: 'Вольфарт', hp: 900 } };
export class Enemies {
  constructor() { this.list = []; this.handlers = {}; }
  setNav() {}
  spawn(type, o = {}) { const e = { type, pos: new THREE.Vector3(o.x || 0, o.y || 0, o.z || 0), hp: 100, dead: false, onDeath: o.onDeath }; this.list.push(e); return e; }
  update() {}
  damage(e, amount) { e.hp -= amount; if (e.hp <= 0 && !e.dead) { e.dead = true; if (e.onDeath) e.onDeath(e); return true; } return false; }
  alertGroup() {}
  killAll() { for (const e of this.list) if (!e.dead) { e.dead = true; if (e.onDeath) e.onDeath(e); } this.list = []; }
  clear() { this.list = []; }
  on(name, fn) { this.handlers[name] = fn; }
}
