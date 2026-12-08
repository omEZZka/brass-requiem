import * as THREE from 'three';
import { G, bus, EV } from '../core/globals.js';
import { damp, approach, clamp } from '../core/mathutil.js';
import { T, builder } from '../world/props_arch.js';

export const WEAPON_DEFS = {
  wpn_wrench: { name: 'Гаечный ключ', slot: 0, melee: true, damage: 40, rate: 1.8, range: 2.3, recoil: 0, sound: 'wrench_swing' },
  wpn_rivet: { name: 'Заклёпочный пистолет', slot: 1, ammo: 'rivets', mag: 10, reserveMax: 120, damage: 20, rate: 5, auto: false, reload: 1.3, spread: 0.012, recoil: 0.035, sound: 'rivet_fire', tracer: 0xffd9a0 },
  wpn_shotgun: { name: 'Паровой дробовик', slot: 2, ammo: 'shells', mag: 4, reserveMax: 40, damage: 9, pellets: 8, rate: 1.1, auto: false, reload: 2.2, spread: 0.075, recoil: 0.1, sound: 'shotgun_fire', tracer: 0xffc890 },
  wpn_tesla: { name: 'Искровой разрядник', slot: 3, ammo: 'coils', mag: 6, reserveMax: 36, damage: 28, chain: 3, rate: 1.5, auto: true, reload: 2.0, range: 15, spread: 0, recoil: 0.03, sound: 'tesla_fire' },
  wpn_aether: { name: 'Эфирная винтовка', slot: 4, ammo: 'cells', mag: 3, reserveMax: 18, damage: 85, pierce: true, rate: 0.8, auto: false, reload: 2.4, spread: 0.003, recoil: 0.08, sound: 'aether_fire', tracer: 0x9fe8ff },
};
const AMMO_ITEM = { rivets: 'ammo_rivets', shells: 'ammo_shells', coils: 'ammo_coils', cells: 'ammo_cells', grenades: 'ammo_grenades' };
const ORDER = ['wpn_wrench', 'wpn_rivet', 'wpn_shotgun', 'wpn_tesla', 'wpn_aether'];
const _eye = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3();
const _mz = new THREE.Vector3();
const _p = new THREE.Vector3();
const _d = new THREE.Vector3();

function model(id, P) {
  const b = builder(P);
  const g = b.g;
  let mz = [0, 0.05, -0.5];
  if (id === 'wpn_wrench') {
    b.add('steel', T(g, g.cyl(0.018, 0.022, 0.42, 8), 0, 0, -0.1, Math.PI / 2), T(g, g.bevelBox(0.09, 0.03, 0.1, 0.008), 0, 0, -0.34), T(g, g.bevelBox(0.03, 0.03, 0.09, 0.006), 0.035, 0, -0.41), T(g, g.bevelBox(0.03, 0.03, 0.09, 0.006), -0.035, 0, -0.41));
    b.add('leather', T(g, g.cyl(0.026, 0.026, 0.16, 8), 0, 0, 0.04, Math.PI / 2));
    b.add('brass', T(g, g.torus(0.026, 0.006, 5, 10), 0, 0, -0.04));
    mz = [0, 0, -0.42];
  } else if (id === 'wpn_rivet') {
    b.add('steel_dark', T(g, g.bevelBox(0.06, 0.09, 0.3, 0.012), 0, 0.02, -0.12), T(g, g.cyl(0.016, 0.02, 0.22, 10), 0, 0.045, -0.36, Math.PI / 2), T(g, g.bevelBox(0.045, 0.13, 0.06, 0.01), 0, -0.07, 0.0, 0.3));
    b.add('copper', T(g, g.sphere(0.05, 10, 8), 0, -0.03, -0.14), T(g, g.cyl(0.012, 0.012, 0.1, 6), 0.03, 0.06, -0.1, 0, 0, Math.PI / 2));
    b.add('brass', T(g, g.ringGeo(0.03, 0.022, 0.012, 12), 0, 0.1, -0.1, Math.PI / 2), T(g, g.bevelBox(0.02, 0.03, 0.05, 0.004), 0, 0.075, -0.02));
    b.add('glow_amber', T(g, g.sphere(0.012, 6, 5), 0.03, 0.1, -0.1));
    mz = [0, 0.045, -0.48];
  } else if (id === 'wpn_shotgun') {
    b.add('steel_dark', T(g, g.cyl(0.028, 0.028, 0.6, 12), 0, 0.04, -0.38, Math.PI / 2), T(g, g.cyl(0.02, 0.02, 0.5, 10), 0, -0.005, -0.34, Math.PI / 2), T(g, g.bevelBox(0.07, 0.1, 0.26, 0.012), 0, 0.02, 0.0));
    b.add('wood_dark', T(g, g.bevelBox(0.055, 0.09, 0.26, 0.015), 0, -0.03, 0.2, -0.18), T(g, g.bevelBox(0.075, 0.06, 0.16, 0.015), 0, -0.01, -0.24));
    b.add('copper', T(g, g.cyl(0.035, 0.035, 0.18, 10), 0, 0.1, -0.08, Math.PI / 2));
    b.add('brass', T(g, g.torus(0.031, 0.006, 5, 12), 0, 0.04, -0.66), T(g, g.ringGeo(0.03, 0.02, 0.01, 12), 0.04, 0.06, 0.02, 0, Math.PI / 2));
    mz = [0, 0.04, -0.7];
  } else if (id === 'wpn_tesla') {
    b.add('steel_dark', T(g, g.bevelBox(0.07, 0.09, 0.28, 0.012), 0, 0.01, -0.06), T(g, g.bevelBox(0.045, 0.12, 0.055, 0.01), 0, -0.075, 0.04, 0.3));
    for (let i = 0; i < 4; i++) b.add('copper', T(g, g.torus(0.05 - i * 0.006, 0.011, 6, 16), 0, 0.03, -0.24 - i * 0.07));
    b.add('brass', T(g, g.cyl(0.012, 0.012, 0.34, 6), 0, 0.03, -0.36, Math.PI / 2), T(g, g.sphere(0.03, 8, 6), 0, 0.03, -0.56));
    b.add('glow_aether', T(g, g.sphere(0.024, 10, 8), 0, 0.03, -0.56), T(g, g.sphere(0.014, 6, 5), 0.03, 0.07, -0.02));
    mz = [0, 0.03, -0.58];
  } else {
    b.add('steel_dark', T(g, g.cyl(0.022, 0.026, 0.7, 12), 0, 0.03, -0.42, Math.PI / 2), T(g, g.bevelBox(0.065, 0.09, 0.3, 0.012), 0, 0.01, -0.04));
    b.add('wood_dark', T(g, g.bevelBox(0.055, 0.1, 0.3, 0.015), 0, -0.03, 0.22, -0.16));
    b.add('glass', T(g, g.cyl(0.03, 0.03, 0.26, 12), 0, 0.085, -0.12, Math.PI / 2));
    b.add('glow_aether', T(g, g.cyl(0.018, 0.018, 0.24, 8), 0, 0.085, -0.12, Math.PI / 2));
    b.add('brass', T(g, g.torus(0.032, 0.006, 5, 12), 0, 0.085, -0.25), T(g, g.torus(0.032, 0.006, 5, 12), 0, 0.085, 0.01), T(g, g.cyl(0.02, 0.02, 0.18, 8), 0, 0.12, 0.02, Math.PI / 2), T(g, g.torus(0.03, 0.008, 5, 12), 0, 0.03, -0.74));
    mz = [0, 0.03, -0.78];
  }
  const grp = b.done();
  const muzzle = new THREE.Object3D();
  muzzle.position.set(mz[0], mz[1], mz[2]);
  grp.add(muzzle);
  grp.userData.muzzle = muzzle;
  return grp;
}

export class Weapons {
  constructor() {
    this.owned = ['wpn_wrench'];
    this.current = 'wpn_wrench';
    this.ammo = { rivets: 30, shells: 0, coils: 0, cells: 0, grenades: 0 };
    this.mags = { rivets: 10, shells: 4, coils: 6, cells: 3 };
    this.models = {};
    this.root = null;
    this.cool = 0;
    this.reloadT = 0;
    this.reloadDur = 0;
    this.kick = 0;
    this.swing = 0;
    this.switchT = 0;
    this.spread = 0;
    this.flash = 0;
    this.swayX = 0;
    this.swayY = 0;
    this.damageMult = () => 1;
  }

  async init() {
    const P = { mats: G.mats, geom: (await import('../gfx/geom.js')), THREE };
    this.root = new THREE.Group();
    this.root.position.set(0.2, -0.19, -0.36);
    G.camera.add(this.root);
    for (const id of ORDER) {
      const m = model(id, P);
      m.visible = false;
      this.root.add(m);
      this.models[id] = m;
    }
    this.models[this.current].visible = true;
    const l = new THREE.PointLight(0xffc878, 0, 3.5, 2);
    l.position.set(0.1, 0, -0.6);
    this.root.add(l);
    this.flashLight = l;
    bus.on(EV.PLAYER_DEAD, () => {
      if (this.root) this.root.visible = false;
    });
    bus.on(EV.PLAYER_SPAWN, () => {
      if (this.root) this.root.visible = true;
    });
  }

  give(id) {
    if (!WEAPON_DEFS[id]) return;
    if (!this.owned.includes(id)) {
      this.owned.push(id);
      this.owned.sort((a, b) => WEAPON_DEFS[a].slot - WEAPON_DEFS[b].slot);
      const d = WEAPON_DEFS[id];
      if (d.ammo) this.mags[d.ammo] = d.mag;
    }
    this.select(id);
  }

  has(id) {
    return this.owned.includes(id);
  }

  select(id) {
    if (!this.has(id) || id === this.current) return;
    this.models[this.current].visible = false;
    this.current = id;
    this.models[id].visible = true;
    this.switchT = 0.3;
    this.reloadT = 0;
    this.cool = Math.max(this.cool, 0.25);
    if (G.audio) G.audio.play('weapon_switch');
    bus.emit(EV.WEAPON_SWITCH, { weapon: id });
  }

  next() {
    const i = this.owned.indexOf(this.current);
    this.select(this.owned[(i + 1) % this.owned.length]);
  }

  prev() {
    const i = this.owned.indexOf(this.current);
    this.select(this.owned[(i - 1 + this.owned.length) % this.owned.length]);
  }

  addAmmo(type, n) {
    const max = type === 'grenades' ? 6 : (WEAPON_DEFS[ORDER.find((w) => WEAPON_DEFS[w].ammo === type)] || { reserveMax: 99 }).reserveMax;
    this.ammo[type] = clamp((this.ammo[type] || 0) + n, 0, max);
  }

  hasAmmo(type) {
    return (this.ammo[type] || 0) > 0;
  }

  ammoCounts() {
    return { ...this.ammo };
  }

  getAmmo(type) {
    return { mag: this.mags[type] || 0, reserve: this.ammo[type] || 0 };
  }

  hudInfo() {
    const d = WEAPON_DEFS[this.current];
    return { id: this.current, name: d.name, mag: d.ammo ? this.mags[d.ammo] : 0, magSize: d.mag || 0, reserve: d.ammo ? this.ammo[d.ammo] : 0, reloading: this.reloadT > 0 ? 1 - this.reloadT / this.reloadDur : null, grenades: this.ammo.grenades };
  }

  slots() {
    return ORDER.map((id) => ({ id, name: WEAPON_DEFS[id].name, active: id === this.current, owned: this.has(id) }));
  }

  reset() {
    this.owned = ['wpn_wrench'];
    this.current = 'wpn_wrench';
    this.ammo = { rivets: 30, shells: 0, coils: 0, cells: 0, grenades: 0 };
    this.mags = { rivets: 10, shells: 4, coils: 6, cells: 3 };
    this.reloadT = 0;
    if (this.models) for (const id of ORDER) this.models[id].visible = id === this.current;
  }

  toJSON() {
    return { owned: [...this.owned], current: this.current, ammo: { ...this.ammo }, mags: { ...this.mags } };
  }

  fromJSON(d) {
    if (d.owned) this.owned = d.owned.filter((x) => WEAPON_DEFS[x]);
    if (!this.owned.includes('wpn_wrench')) this.owned.unshift('wpn_wrench');
    if (d.current && this.has(d.current)) this.current = d.current;
    this.ammo = { ...this.ammo, ...(d.ammo || {}) };
    this.mags = { ...this.mags, ...(d.mags || {}) };
    if (this.models) for (const id of ORDER) this.models[id].visible = id === this.current;
  }

  muzzlePos(out) {
    const m = this.models[this.current];
    return m.userData.muzzle.getWorldPosition(out);
  }

  aim(spread, out) {
    G.player.getEye(_eye);
    G.player.getForward(_dir);
    if (spread > 0) {
      _right.set(Math.cos(G.player.yaw), 0, -Math.sin(G.player.yaw));
      _up.crossVectors(_right, _dir);
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * spread;
      out.copy(_dir).addScaledVector(_right, Math.cos(a) * r).addScaledVector(_up, Math.sin(a) * r).normalize();
    } else out.copy(_dir);
    return out;
  }

  shootRay(dmg, opts = {}) {
    this.aim(opts.spread || 0, _d);
    const hitW = G.physics.raycast(_eye, _d, 80, 'bullets');
    const hitE = G.enemies.raycast ? G.enemies.raycast(_eye, _d, hitW ? hitW.dist : 80) : null;
    this.muzzlePos(_mz);
    if (hitE) {
      const killed = G.enemies.damage(hitE.enemy, dmg, hitE.point, _d);
      if (G.fx) G.fx.impact(hitE.point, _d.clone().negate(), 'metal');
      if (G.audio) G.audio.play('impact_automaton', { pos: hitE.point, volume: 0.7 });
      if (G.ui && G.ui.hud && G.ui.hud.hitMarker) G.ui.hud.hitMarker(killed);
      bus.emit(EV.WEAPON_HIT, { point: hitE.point, normal: _d.clone().negate(), surface: 'metal', target: hitE.enemy, kill: killed });
      if (G.fx && opts.tracer) G.fx.tracer(_mz, hitE.point, opts.tracer);
      return hitE;
    }
    const end = hitW ? hitW.point : _p.copy(_eye).addScaledVector(_d, 80);
    if (hitW) {
      if (G.fx) G.fx.impact(hitW.point, hitW.normal, hitW.collider.surface);
      if (G.audio) G.audio.play('impact_' + (hitW.collider.surface === 'wood' ? 'wood' : hitW.collider.surface === 'metal' ? 'metal' : 'stone'), { pos: hitW.point, volume: 0.5 });
    }
    if (G.fx && opts.tracer) G.fx.tracer(_mz, end, opts.tracer);
    return hitW;
  }

  fire() {
    const d = WEAPON_DEFS[this.current];
    const up = G.story && G.story.upgrades ? G.story.upgrades : {};
    const dmgK = 1 + (up.up_damage || 0) * 0.15;
    if (d.melee) {
      this.swing = 1;
      if (G.audio) G.audio.play(d.sound);
      G.player.getEye(_eye);
      G.player.getForward(_dir);
      const e = G.enemies.nearestInCone ? G.enemies.nearestInCone(_eye, _dir, d.range, 0.45) : null;
      if (e) {
        _p.copy(e.pos);
        _p.y += 1.1;
        const killed = G.enemies.damage(e, d.damage * dmgK, _p, _dir);
        if (G.audio) G.audio.play('wrench_hit', { pos: _p });
        if (G.fx) G.fx.impact(_p, _dir.clone().negate(), 'metal');
        if (G.ui && G.ui.hud && G.ui.hud.hitMarker) G.ui.hud.hitMarker(killed);
        G.player.addShake(0.15);
      } else {
        const hw = G.physics.raycast(_eye, _dir, d.range, 'bullets');
        if (hw) {
          if (G.fx) G.fx.impact(hw.point, hw.normal, hw.collider.surface);
          if (G.audio) G.audio.play('wrench_hit', { pos: hw.point, volume: 0.6 });
        }
      }
      return true;
    }
    if (this.mags[d.ammo] <= 0) {
      if (G.audio) G.audio.play('empty_click');
      bus.emit(EV.WEAPON_EMPTY, { weapon: this.current });
      this.startReload();
      return false;
    }
    this.mags[d.ammo]--;
    this.kick = Math.min(1, this.kick + 1);
    this.flash = 1;
    this.spread = Math.min(1, this.spread + 0.25);
    if (G.audio) G.audio.play(d.sound);
    this.muzzlePos(_mz);
    if (G.fx) G.fx.muzzleFlash(_mz, _dir.set(0, 0, -1).applyQuaternion(G.camera.quaternion), d.pellets ? 1.6 : 1);
    if (this.current === 'wpn_tesla') this.fireTesla(d, dmgK);
    else if (d.pierce) this.firePierce(d, dmgK);
    else if (d.pellets) {
      for (let i = 0; i < d.pellets; i++) this.shootRay(d.damage * dmgK, { spread: d.spread, tracer: d.tracer });
      G.player.addShake(0.25);
    } else this.shootRay(d.damage * dmgK, { spread: d.spread, tracer: d.tracer });
    bus.emit(EV.WEAPON_FIRE, { weapon: this.current, pos: _mz });
    if (G.enemies && G.enemies.hearShot) G.enemies.hearShot(_eye);
    if (globalThis.Android && globalThis.Android.vibrate) globalThis.Android.vibrate(d.pellets ? 30 : 12);
    if (this.mags[d.ammo] === 0) this.startReload();
    return true;
  }

  fireTesla(d, dmgK) {
    G.player.getEye(_eye);
    G.player.getForward(_dir);
    this.muzzlePos(_mz);
    const list = G.enemies.chainTargets ? G.enemies.chainTargets(_eye, _dir, d.range, d.chain) : [];
    if (!list.length) {
      const hw = G.physics.raycast(_eye, _dir, d.range, 'bullets');
      if (G.fx) G.fx.lightning(_mz, hw ? hw.point : _p.copy(_eye).addScaledVector(_dir, d.range));
      return;
    }
    let from = _mz.clone();
    let kill = false;
    for (const e of list) {
      _p.copy(e.pos);
      _p.y += e.type === 'drone' ? 0 : e.height ? e.height * 0.6 : 1.1;
      if (G.fx) G.fx.lightning(from, _p);
      const k = G.enemies.damage(e, d.damage * dmgK, _p, _dir, { stun: 1.2 });
      kill = kill || k;
      if (e.stun) e.stun = 1.2;
      from = _p.clone();
    }
    if (G.ui && G.ui.hud && G.ui.hud.hitMarker) G.ui.hud.hitMarker(kill);
  }

  firePierce(d, dmgK) {
    this.aim(d.spread, _d);
    const hw = G.physics.raycast(_eye, _d, 80, 'bullets');
    const max = hw ? hw.dist : 80;
    this.muzzlePos(_mz);
    const hits = G.enemies.raycastAll ? G.enemies.raycastAll(_eye, _d, max) : [];
    let kill = false;
    for (const h of hits) kill = G.enemies.damage(h.enemy, d.damage * dmgK, h.point, _d) || kill;
    const end = hw ? hw.point : _p.copy(_eye).addScaledVector(_d, 80);
    if (G.fx) G.fx.beam(_mz, end, d.tracer, 0.05);
    if (hw && G.fx) G.fx.impact(hw.point, hw.normal, hw.collider.surface);
    if (hits.length && G.ui && G.ui.hud && G.ui.hud.hitMarker) G.ui.hud.hitMarker(kill);
    G.player.addShake(0.2);
  }

  throwGrenade() {
    if (this.ammo.grenades <= 0) return;
    this.ammo.grenades--;
    G.player.getEye(_eye);
    G.player.getForward(_dir);
    _d.copy(_dir);
    _d.y += 0.22;
    _d.normalize();
    _p.copy(_eye).addScaledVector(_dir, 0.5);
    _p.y -= 0.1;
    G.projectiles.spawn({ kind: 'grenade', pos: _p, dir: _d, speed: 15, damage: 120, owner: 'player', radius: 0.12, gravity: 15, life: 3, explosion: 5 });
    if (G.audio) G.audio.play('grenade_throw');
    this.swing = 0.6;
  }

  startReload() {
    const d = WEAPON_DEFS[this.current];
    if (!d.ammo || this.reloadT > 0 || this.mags[d.ammo] >= d.mag || this.ammo[d.ammo] <= 0) return;
    const up = G.story && G.story.upgrades ? G.story.upgrades.up_reload || 0 : 0;
    this.reloadDur = d.reload * (1 - up * 0.2);
    this.reloadT = this.reloadDur;
    if (G.audio) G.audio.play('reload_start');
    bus.emit(EV.WEAPON_RELOAD, { weapon: this.current });
  }

  finishReload() {
    const d = WEAPON_DEFS[this.current];
    const need = d.mag - this.mags[d.ammo];
    const n = Math.min(need, this.ammo[d.ammo]);
    this.mags[d.ammo] += n;
    this.ammo[d.ammo] -= n;
    if (G.audio) G.audio.play('reload_end');
  }

  update(dt) {
    if (!this.root) return;
    const inp = G.input;
    const active = G.state === 'playing' && G.player.alive;
    this.root.visible = active || G.state === 'dialogue';
    if (!active) return;
    for (let i = 0; i < 5; i++) if (inp.pressed('weapon' + (i + 1))) this.select(ORDER[i]);
    if (inp.pressed('nextWeapon')) this.next();
    if (inp.pressed('prevWeapon')) this.prev();
    if (inp.pressed('reload')) this.startReload();
    if (inp.pressed('alt')) this.throwGrenade();
    this.cool = Math.max(0, this.cool - dt);
    const d = WEAPON_DEFS[this.current];
    const want = d.auto ? inp.down('fire') : inp.pressed('fire');
    if (want && this.cool <= 0 && this.reloadT <= 0 && this.switchT <= 0) {
      if (this.fire()) this.cool = 1 / d.rate;
      else this.cool = 0.25;
    }
    if (this.reloadT > 0) {
      this.reloadT -= dt;
      if (this.reloadT <= 0) {
        this.reloadT = 0;
        this.finishReload();
      }
    }
    this.kick = damp(this.kick, 0, 9, dt);
    this.swing = damp(this.swing, 0, 7, dt);
    this.switchT = Math.max(0, this.switchT - dt);
    this.spread = damp(this.spread, 0, 4, dt);
    this.flash = Math.max(0, this.flash - dt * 9);
    this.flashLight.intensity = this.flash * 40;
    this.swayX = damp(this.swayX, clamp(-inp.lookDX * 3, -0.06, 0.06), 8, dt);
    this.swayY = damp(this.swayY, clamp(inp.lookDY * 3, -0.06, 0.06), 8, dt);
    const p = G.player;
    const bob = p.bobAmt || 0;
    const bx = Math.cos(p.bobPhase) * 0.012 * bob;
    const by = Math.abs(Math.sin(p.bobPhase)) * 0.014 * bob;
    const rl = this.reloadT > 0 ? Math.sin((1 - this.reloadT / this.reloadDur) * Math.PI) : 0;
    const sw = this.switchT > 0 ? this.switchT / 0.3 : 0;
    const sg = this.swing;
    this.root.position.set(0.2 + bx + this.swayX, -0.19 - by + this.swayY - rl * 0.12 - sw * 0.25 - p.landDip * 0.5, -0.36 + this.kick * (d.recoil || 0.02) * 2 + sg * 0.12);
    this.root.rotation.set(this.kick * (d.recoil || 0.02) * 3 - rl * 0.6 - sw * 0.8 - sg * (d.melee ? 1.1 : 0.2), this.swayX * 1.5 + sg * (d.melee ? 0.7 : 0), -sg * (d.melee ? 0.5 : 0.1));
  }
}

void AMMO_ITEM;
void approach;
