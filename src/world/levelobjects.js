import * as THREE from 'three';
import { G } from '../core/globals.js';
import { approach } from '../core/mathutil.js';

const AMMO_MODEL = { ammo_rivets: 'rivets', ammo_shells: 'shells', ammo_coils: 'coils', ammo_cells: 'cells', ammo_grenades: 'grenades' };
const MODEL = { medkit: 'pickup_health', cogs: 'pickup_cog', music_box: 'pickup_music_box', watch_spring: 'pickup_watch_spring', bomb_zenith: 'pickup_bomb', brass_flower: 'pickup_flower' };
const _p = new THREE.Vector3();

export function modelFor(item) {
  if (AMMO_MODEL[item]) return ['pickup_ammo', { kind: AMMO_MODEL[item] }];
  if (item.startsWith('gear_seraph')) return ['pickup_gear_seraph', {}];
  if (item.startsWith('key_')) return ['pickup_key', {}];
  return [MODEL[item] || 'pickup_item', {}];
}

export function itemName(item) {
  const it = G.story.data.ITEMS ? G.story.data.ITEMS[item] : null;
  return it ? it.name : item;
}

export function addModel(name, params, x, y, z, rotY = 0) {
  const m = G.props.create(name, params || {});
  m.position.set(x, y, z);
  m.rotation.y = rotY;
  this.root.add(m);
  return m;
}

export function addDoor(o) {
  const at = o.at;
  const m = this.addModel(o.model || 'door_wood', { w: at.w, h: at.h, r: at.w / 2 }, at.x, at.y, at.z, at.axis === 'x' ? 0 : Math.PI / 2);
  const hx = at.axis === 'x' ? at.w / 2 : 0.08;
  const hz = at.axis === 'x' ? 0.08 : at.w / 2;
  const col = G.physics.addBox({ min: [at.x - hx, at.y, at.z - hz], max: [at.x + hx, at.y + at.h, at.z + hz], surface: 'wood', tag: o.id });
  const d = { id: o.id, m, col, open: 0, target: 0, locked: !!o.locked, key: o.key || null, auto: o.auto !== false, flag: o.flag || null, lockedText: o.lockedText || 'Заперто', onUse: o.onUse, x: at.x, y: at.y, z: at.z, w: at.w, h: at.h, axis: at.axis, moving: 0 };
  this.doors.set(o.id, d);
  this.interactables.push({
    pos: new THREE.Vector3(at.x, at.y + at.h * 0.5, at.z),
    r: 2.6,
    prompt: () => (d.locked ? (d.key && G.story.has(d.key) ? 'Отпереть' : d.lockedText) : d.auto ? null : d.target > 0.5 ? 'Закрыть' : 'Открыть'),
    use: () => this.useDoor(d),
  });
  if (d.flag && G.story.flag(d.flag)) {
    d.locked = false;
    d.open = 1;
    d.target = 1;
    col.enabled = false;
    if (m.userData.setState) m.userData.setState('open', 1);
  }
  return d;
}

export function setDoor(id, open) {
  const d = this.doors.get(id);
  if (d && !d.locked) d.target = open ? 1 : 0;
}

export function lockDoor(id, lock) {
  const d = this.doors.get(id);
  if (!d) return;
  d.locked = lock;
  if (lock) d.target = 0;
}

export function useDoor(d) {
  if (d.locked) {
    if (d.key && G.story.has(d.key)) {
      d.locked = false;
      d.target = 1;
      if (G.audio) G.audio.play('door_unlock', { pos: _p.set(d.x, d.y + 1, d.z) });
      if (d.onUse) d.onUse(this.L);
    } else {
      if (G.audio) G.audio.play('door_locked', { pos: _p.set(d.x, d.y + 1, d.z) });
      if (G.ui && G.ui.toast) G.ui.toast(d.lockedText, 'key');
    }
    return;
  }
  d.target = d.target > 0.5 ? 0 : 1;
}

export function updateDoors(dt) {
  const pp = G.player.pos;
  for (const d of this.doors.values()) {
    if (d.flag && d.locked && G.story.flag(d.flag)) {
      d.locked = false;
      d.target = 1;
    }
    if (d.locked) d.target = 0;
    else if (d.auto) {
      let near = Math.hypot(pp.x - d.x, pp.z - d.z) < 2.0 + d.w / 2 && Math.abs(pp.y - d.y) < 2.6;
      if (!near && G.enemies && G.enemies.list) {
        for (const e of G.enemies.list) {
          if (e.pos && Math.hypot(e.pos.x - d.x, e.pos.z - d.z) < 1.6 + d.w / 2 && Math.abs(e.pos.y - d.y) < 2.6) {
            near = true;
            break;
          }
        }
      }
      d.target = near ? 1 : 0;
    }
    if (d.open !== d.target) {
      if (!d.moving) {
        d.moving = 1;
        if (G.audio) G.audio.play(d.target > d.open ? 'door_open' : 'door_close', { pos: _p.set(d.x, d.y + 1, d.z) });
      }
      d.open = approach(d.open, d.target, dt * 1.5);
      if (d.m.userData.setState) d.m.userData.setState('open', d.open);
      d.col.enabled = d.open < 0.55;
      if (d.open === d.target) d.moving = 0;
    }
  }
}

export function addLever(o) {
  const valve = !!o.valve;
  const m = this.addModel(valve ? 'valve_wheel' : 'lever_floor', { h: o.h || 1.1, r: o.r || 0.35 }, o.x, o.y || 0, o.z, o.rotY || 0);
  const st = { on: !!(o.flag && G.story.flag(o.flag)), used: false };
  if (st.on && m.userData.setState) m.userData.setState(valve ? 'turn' : 'on', 1);
  this.interactables.push({
    pos: new THREE.Vector3(o.x, (o.y || 0) + 0.9, o.z),
    r: 2.2,
    prompt: () => (o.once !== false && st.used ? null : o.prompt || (valve ? 'Повернуть вентиль' : 'Дёрнуть рычаг')),
    use: () => {
      if (o.once !== false && st.used) return;
      st.used = true;
      st.on = o.once !== false ? true : !st.on;
      if (m.userData.setState) m.userData.setState(valve ? 'turn' : 'on', st.on ? 1 : 0);
      if (G.audio) G.audio.play(valve ? 'valve' : 'lever', { pos: _p.set(o.x, (o.y || 0) + 1, o.z) });
      if (valve && G.fx) G.fx.steamBurst([o.x, (o.y || 0) + 0.6, o.z], [0, 1, 0], 1);
      if (o.flag) G.story.setFlag(o.flag, true);
      if (o.onUse) o.onUse(this.L, st.on);
    },
  });
}

export function addKeypad(o) {
  const m = this.addModel('keypad', {}, o.x, o.y || 0, o.z, o.rotY || 0);
  if (o.flag && G.story.flag(o.flag) && m.userData.setState) m.userData.setState('locked', false);
  this.interactables.push({
    pos: new THREE.Vector3(o.x, (o.y || 0) + 1.2, o.z),
    r: 2.2,
    prompt: () => (o.flag && G.story.flag(o.flag) ? null : 'Ввести код'),
    use: () => {
      if (this.keypad || !G.ui || !G.ui.showKeypad) return;
      this.keypad = { ...o, m };
      if (G.game) G.game.setState('dialogue');
      Promise.resolve(G.ui.showKeypad({ title: o.title || 'Кодовый замок', hint: o.hint || '', length: String(o.code).length })).then((v) => this.keypadResult(v));
    },
  });
}

export function keypadResult(v) {
  const o = this.keypad;
  this.keypad = null;
  if (G.game) G.game.setState('playing');
  if (!o) return;
  if (v === String(o.code)) {
    if (G.audio) G.audio.play('keypad_ok');
    if (o.m && o.m.userData.setState) o.m.userData.setState('locked', false);
    if (o.flag) G.story.setFlag(o.flag, true);
    if (o.onUnlock) o.onUnlock(this.L);
  } else if (v !== null && v !== undefined) {
    if (G.audio) G.audio.play('keypad_err');
    if (G.ui && G.ui.toast) G.ui.toast('Неверный код', 'key');
  }
}

export function addTerminal(o) {
  this.addModel('terminal', { w: o.w || 0.9 }, o.x, o.y || 0, o.z, o.rotY || 0);
  this.interactables.push({
    pos: new THREE.Vector3(o.x, (o.y || 0) + 1.2, o.z),
    r: 2.3,
    prompt: () => o.prompt || 'Терминал',
    use: () => {
      if (G.audio) G.audio.play('terminal_on');
      if (G.story.reading || G.story.dialogue) return;
      if (G.ui && G.ui.showNote) {
        G.story.reading = true;
        if (G.game) G.game.setState('dialogue');
        Promise.resolve(G.ui.showNote({ title: o.title || 'Терминал', author: 'ГИЛЬДИЯ ЧАСОВЩИКОВ', date: '', text: Array.isArray(o.text) ? o.text : [o.text || ''] })).then(() => G.story.noteClosed());
      }
      if (o.onUse) o.onUse(this.L);
    },
  });
}

export function addPickup(item, o) {
  const [name, params] = modelFor(item);
  const m = this.addModel(name, params, o.x, (o.y || 0) + 0.3, o.z);
  this.pickups.push({ item, n: o.n || 1, x: o.x, y: o.y || 0, z: o.z, m, t: Math.random() * 6 });
}

export function updatePickups(dt) {
  const pp = G.player.pos;
  for (let i = this.pickups.length - 1; i >= 0; i--) {
    const p = this.pickups[i];
    p.t += dt;
    p.m.rotation.y += dt * 1.4;
    p.m.position.y = p.y + 0.3 + Math.sin(p.t * 2.2) * 0.05;
    if (Math.hypot(pp.x - p.x, pp.z - p.z) < 1.15 && Math.abs(pp.y - p.y) < 2 && G.player.alive) {
      if (p.item === 'medkit') {
        if (G.player.health >= G.player.maxHealth) continue;
        G.player.heal(50);
        if (G.audio) G.audio.play('pickup_health');
        if (G.ui && G.ui.toast) G.ui.toast('Аптечка: +50 здоровья', 'health');
      } else G.story.give(p.item, p.n);
      this.root.remove(p.m);
      this.pickups.splice(i, 1);
    }
  }
}

export function addItem(item, o) {
  const [name, params] = modelFor(item);
  const m = this.addModel(name, params, o.x, (o.y || 0) + 0.3, o.z);
  const it = {
    pos: new THREE.Vector3(o.x, (o.y || 0) + 0.3, o.z),
    r: 2.3,
    prompt: () => `Взять: ${itemName(item)}`,
    use: () => {
      G.story.give(item, o.n || 1);
      this.root.remove(m);
      const i = this.interactables.indexOf(it);
      if (i >= 0) this.interactables.splice(i, 1);
    },
  };
  this.interactables.push(it);
}

export function addNote(id, o) {
  this.addModel('pickup_note', {}, o.x, (o.y || 0) + 0.3, o.z);
  this.interactables.push({ pos: new THREE.Vector3(o.x, (o.y || 0) + 0.3, o.z), r: 2.3, prompt: () => 'Прочитать', use: () => G.story.readNote(id) });
}

export function addChest(o) {
  const m = this.addModel('chest', { w: o.w || 0.9 }, o.x, o.y || 0, o.z, o.rotY || 0);
  let opened = false;
  this.interactables.push({
    pos: new THREE.Vector3(o.x, (o.y || 0) + 0.5, o.z),
    r: 2.3,
    prompt: () => (opened ? null : 'Открыть сундук'),
    use: () => {
      if (opened) return;
      opened = true;
      if (G.audio) G.audio.play('chest_open', { pos: _p.set(o.x, (o.y || 0) + 0.5, o.z) });
      if (m.userData.setState) m.userData.setState('open', 1);
      for (const [it, n] of o.loot || []) G.story.give(it, n);
      if (o.flag) G.story.setFlag(o.flag, true);
    },
  });
}

export function addWorkbench(o) {
  this.addModel('workbench_upgrade', {}, o.x, o.y || 0, o.z, o.rotY || 0);
  this.interactables.push({ pos: new THREE.Vector3(o.x, (o.y || 0) + 1.0, o.z), r: 2.5, prompt: () => 'Верстак: улучшения', use: () => G.game && G.game.openJournal('upgrades') });
}

export function addLift(o) {
  if (o.to) this.teleports.push({ x: o.to.x, y: o.to.y, z: o.to.z });
  this.addModel('lift_platform', { w: o.w || 2, d: o.d || 2 }, o.x, o.y || 0, o.z, 0);
  this.interactables.push({
    pos: new THREE.Vector3(o.x, (o.y || 0) + 1.0, o.z),
    r: 2.4,
    prompt: () => o.label || 'Подняться',
    use: () => {
      if (G.player.blockInput) return;
      if (o.key && !G.story.has(o.key)) {
        if (G.audio) G.audio.play('door_locked');
        if (G.ui && G.ui.toast) G.ui.toast(o.lockedText || 'Нужен ключ', 'key');
        return;
      }
      G.player.blockInput = true;
      if (G.audio) G.audio.play('lift_start');
      if (G.ui && G.ui.fade) G.ui.fade(1, 0.5);
      this.timers.push({
        t: 0.65,
        fn: () => {
          G.player.pos.set(o.to.x, o.to.y, o.to.z);
          G.player.vel.set(0, 0, 0);
          G.player.yaw = o.to.yaw || 0;
          G.player.pitch = 0;
          G.player.blockInput = false;
          if (G.audio) G.audio.play('lift_stop');
          if (G.ui && G.ui.fade) G.ui.fade(0, 0.6);
          if (o.flag) G.story.setFlag(o.flag, true);
          if (o.onUse) o.onUse(this.L);
        },
      });
    },
  });
}

export function addUse(o) {
  this.interactables.push({
    pos: new THREE.Vector3(o.x, o.y ?? 1, o.z),
    r: o.r ?? 2.3,
    prompt: () => (typeof o.prompt === 'function' ? o.prompt() : o.prompt || null),
    use: () => {
      if (o.enabled && !o.enabled()) return;
      if (o.sound && G.audio) G.audio.play(o.sound, { pos: _p.set(o.x, o.y ?? 1, o.z) });
      o.onUse(this.L);
    },
  });
}
