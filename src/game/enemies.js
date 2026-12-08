import * as THREE from 'three';
import { G, bus, EV } from '../core/globals.js';
import { damp, dampAngle, angleDiff } from '../core/mathutil.js';
import * as geom from '../gfx/geom.js';
import { buildEnemyModel } from './enemymodels.js';
import { think, animate } from './enemyai.js';

export const ENEMY_TYPES = {
  guard: { name: 'Страж', hp: 70, speed: 3.4, damage: 14, range: 1.8, sight: 18, radius: 0.4, height: 1.85, melee: true, cdr: 1.1, wind: 0.32, alert: 'guard_alert', attack: 'guard_attack', hit: 'guard_hit', death: 'guard_death', cogs: [4, 9] },
  drone: { name: 'Стрекоза', hp: 35, speed: 5.5, damage: 8, range: 14, sight: 20, radius: 0.45, height: 0.6, fly: 2.6, cdr: 1.5, wind: 0.25, death: 'drone_death', cogs: [3, 7] },
  hound: { name: 'Гончая', hp: 45, speed: 6.8, damage: 10, range: 1.9, sight: 18, radius: 0.45, height: 1.0, melee: true, cdr: 0.9, wind: 0.22, alert: 'hound_growl', attack: 'hound_bite', hit: 'guard_hit', death: 'hound_death', cogs: [3, 6] },
  heavy: { name: 'Молотобоец', hp: 320, speed: 2.2, damage: 35, range: 2.7, sight: 20, radius: 0.75, height: 2.5, cdr: 2.2, wind: 0.6, cannon: 30, cdr2: 3.2, death: 'heavy_death', cogs: [40, 60] },
  sentry: { name: 'Турель', hp: 90, speed: 0, damage: 6, range: 22, sight: 22, radius: 0.45, height: 1.4, cdr: 0.33, wind: 0, death: 'automaton_break', cogs: [8, 12] },
  boss_volfart: { name: 'Вольфарт', hp: 900, speed: 4.0, damage: 25, range: 2.5, sight: 40, radius: 0.5, height: 2.5, cdr: 1.4, wind: 0.4, death: 'boss_death', cogs: [0, 0] },
};

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _t = new THREE.Vector3();

function rayBox(o, d, min, max, tMax) {
  let tmin = 0;
  let tmax = tMax;
  for (let i = 0; i < 3; i++) {
    const oi = i === 0 ? o.x : i === 1 ? o.y : o.z;
    const di = i === 0 ? d.x : i === 1 ? d.y : d.z;
    const mn = i === 0 ? min[0] : i === 1 ? min[1] : min[2];
    const mx = i === 0 ? max[0] : i === 1 ? max[1] : max[2];
    if (Math.abs(di) < 1e-9) {
      if (oi < mn || oi > mx) return -1;
      continue;
    }
    let t1 = (mn - oi) / di;
    let t2 = (mx - oi) / di;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    if (t1 > tmin) tmin = t1;
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return -1;
  }
  return tmin;
}

export class Enemies {
  constructor() {
    this.list = [];
    this.nav = null;
    this.handlers = { dead: [], phase: [] };
    this.pathBudget = 2;
    this.root = new THREE.Group();
    this.root.name = 'enemies';
  }

  setNav(nav) {
    this.nav = nav;
  }

  on(name, fn) {
    if (this.handlers[name]) this.handlers[name].push(fn);
  }

  _emit(name, ...args) {
    for (const fn of this.handlers[name] || []) fn(...args);
  }

  spawn(type, o = {}) {
    const def = ENEMY_TYPES[type];
    if (!def) {
      console.warn(`[enemies] неизвестный тип "${type}"`);
      return null;
    }
    if (G.scene && !this.root.parent) G.scene.add(this.root);
    const model = buildEnemyModel(type, { mats: G.mats, geom });
    const e = {
      type, def, model, group: model.group,
      pos: new THREE.Vector3(o.x || 0, o.y || 0, o.z || 0),
      vel: new THREE.Vector3(),
      radius: def.radius, height: def.height, stepHeight: 0.45, onGround: false, wasGround: false, hitWall: false,
      yaw: o.yaw || 0, hp: def.hp, maxHp: def.hp, dead: false,
      state: 'idle', alerted: false, dormant: !!o.dormant, team: o.group || null, onDeath: o.onDeath || null, onPhase: o.onPhase || null,
      patrol: o.patrol || null, patrolI: 0, path: null, pathI: 0, repath: 0,
      attackT: Math.random() * 0.5, wind: 0, atkAnim: 0, stun: 0, phase: 1, t: Math.random() * 10, seeT: 0, lostT: 0,
      lastSeen: new THREE.Vector3(), strafe: Math.random() < 0.5 ? -1 : 1, see: false, wakeT: 0, stepT: 0, moveAmt: 0,
      cdr2: 1.5, beamT: 4, beam: 0, blinkT: 4, burst: 0, inv: 0,
    };
    if (def.fly) e.pos.y += def.fly;
    e.group.position.copy(e.pos);
    e.group.rotation.y = e.yaw;
    this.root.add(e.group);
    this.list.push(e);
    bus.emit(EV.ENEMY_SPAWN, { enemy: e });
    return e;
  }

  alert(e, silent = false) {
    if (e.dead || e.alerted) return;
    e.alerted = true;
    e.state = 'combat';
    e.dormant = false;
    e.lastSeen.copy(G.player.pos);
    e.seeT = 1;
    if (!silent) {
      if (G.audio && e.def.alert) G.audio.play(e.def.alert, { pos: e.pos });
      bus.emit(EV.ENEMY_ALERT, { enemy: e });
    }
    if (e.team) this.alertGroup(e.team, e.pos, true);
  }

  alertGroup(group, pos, silent = false) {
    for (const e of this.list) {
      if (e.dead || e.alerted) continue;
      if (group ? e.team === group : e.pos.distanceTo(pos) < 12) this.alert(e, silent);
    }
  }

  hearShot(pos) {
    for (const e of this.list) {
      if (e.dead || e.alerted || e.dormant) continue;
      if (e.pos.distanceTo(pos) < 28) {
        this.alert(e);
        e.lastSeen.copy(pos);
      }
    }
  }

  sees(e) {
    const pl = G.player;
    if (!pl.alive) return false;
    const dx = pl.pos.x - e.pos.x;
    const dz = pl.pos.z - e.pos.z;
    const d = Math.hypot(dx, dz);
    if (d > e.def.sight) return false;
    if (Math.abs(pl.pos.y - e.pos.y) > 6 && !e.def.fly) return false;
    if (!e.alerted) {
      if (Math.abs(angleDiff(e.yaw, Math.atan2(dx, dz))) > 1.0 && d > 3) return false;
      if (pl.crouched && d > e.def.sight * 0.55) return false;
    }
    _a.set(e.pos.x, e.pos.y + (e.def.fly ? 0 : e.height * 0.85), e.pos.z);
    _b.set(pl.pos.x, pl.pos.y + pl.curEye * 0.8, pl.pos.z);
    return G.physics.lineOfSight(_a, _b);
  }

  moveTo(e, tx, ty, tz, speed, dt) {
    let gx = tx;
    let gz = tz;
    const direct = Math.hypot(tx - e.pos.x, tz - e.pos.z) < 2.2;
    if (!direct && this.nav && e.repath <= 0 && this.pathBudget > 0) {
      this.pathBudget--;
      e.repath = 0.5 + Math.random() * 0.4;
      _t.set(tx, this.nav.heightAt(tx, tz, ty) ?? ty, tz);
      e.path = this.nav.findPath(e.pos, _t);
      e.pathI = 0;
    }
    if (!direct && e.path && e.pathI < e.path.length) {
      let p = e.path[e.pathI];
      if (Math.hypot(p.x - e.pos.x, p.z - e.pos.z) < 0.7 && e.pathI < e.path.length - 1) p = e.path[++e.pathI];
      gx = p.x;
      gz = p.z;
    }
    const dx = gx - e.pos.x;
    const dz = gz - e.pos.z;
    const d = Math.hypot(dx, dz);
    if (d > 0.05) {
      e.vel.x = damp(e.vel.x, (dx / d) * speed, 10, dt);
      e.vel.z = damp(e.vel.z, (dz / d) * speed, 10, dt);
      e.yaw = dampAngle(e.yaw, Math.atan2(dx, dz), 9, dt);
    }
    return d;
  }

  stop(e, dt, faceX, faceZ) {
    e.vel.x = damp(e.vel.x, 0, 12, dt);
    e.vel.z = damp(e.vel.z, 0, 12, dt);
    if (faceX !== undefined) e.yaw = dampAngle(e.yaw, Math.atan2(faceX - e.pos.x, faceZ - e.pos.z), 9, dt);
  }

  update(dt) {
    this.pathBudget = 2;
    const list = this.list;
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (e.dead) continue;
      e.t += dt;
      e.repath -= dt;
      e.attackT -= dt;
      e.cdr2 -= dt;
      e.inv = Math.max(0, e.inv - dt);
      if (e.dormant) {
        e.wakeT -= dt;
        if (e.wakeT <= 0) {
          e.wakeT = 0.3;
          if (G.player.pos.distanceTo(e.pos) < 9 && this.sees(e)) this.alert(e);
        }
        continue;
      }
      if (e.stun > 0) {
        e.stun -= dt;
        this.stop(e, dt);
        if (Math.random() < dt * 6 && G.particles) G.particles.sparks([e.pos.x, e.pos.y + e.height * 0.6, e.pos.z], [0, 1, 0], 3);
      } else {
        e.see = this.sees(e);
        if (e.see) {
          e.lastSeen.copy(G.player.pos);
          e.lostT = 0;
          e.seeT += dt;
          if (!e.alerted && (e.seeT > 0.35 || e.pos.distanceTo(G.player.pos) < 4)) this.alert(e);
        } else {
          e.seeT = Math.max(0, e.seeT - dt * 0.5);
          e.lostT += dt;
        }
        think(this, e, dt);
      }
      if (!e.def.fly && e.def.speed > 0) {
        e.vel.y = Math.max(-30, e.vel.y - 18 * dt);
        G.physics.moveCharacter(e, dt);
      }
      animate(e, dt);
      e.group.position.copy(e.pos);
      e.group.rotation.y = e.yaw;
    }
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (a.dead || a.def.speed === 0) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (b.dead || b.def.speed === 0) continue;
        const dx = b.pos.x - a.pos.x;
        const dz = b.pos.z - a.pos.z;
        const d = Math.hypot(dx, dz);
        const min = a.radius + b.radius;
        if (d < min && d > 1e-4 && Math.abs(a.pos.y - b.pos.y) < 2) {
          const k = (min - d) * 0.5;
          a.pos.x -= (dx / d) * k;
          a.pos.z -= (dz / d) * k;
          b.pos.x += (dx / d) * k;
          b.pos.z += (dz / d) * k;
        }
      }
    }
  }

  damage(e, amount, point, dir, opts = {}) {
    if (!e || e.dead) return false;
    if (e.inv > 0) return false;
    if (e.type === 'heavy' && dir) {
      const fx = Math.sin(e.yaw);
      const fz = Math.cos(e.yaw);
      if (dir.x * fx + dir.z * fz > 0.45) {
        amount *= 2;
        if (G.fx && point) G.fx.steamBurst([point.x, point.y, point.z], [dir.x, dir.y, dir.z], 1);
      }
    }
    e.hp -= amount;
    if (opts.stun) e.stun = Math.max(e.stun, opts.stun);
    this.alert(e);
    if (G.audio && e.def.hit) G.audio.play(e.def.hit, { pos: e.pos, volume: 0.7 });
    bus.emit(EV.ENEMY_DAMAGE, { enemy: e, amount, point });
    if (e.type === 'boss_volfart') {
      const ph = e.hp < e.maxHp * 0.33 ? 3 : e.hp < e.maxHp * 0.66 ? 2 : 1;
      if (ph > e.phase && e.hp > 0) {
        e.phase = ph;
        e.inv = 1.2;
        e.beamT = 2;
        e.blinkT = 0.5;
        if (G.audio) G.audio.play('boss_voice', { pos: e.pos });
        bus.emit(EV.ENEMY_PHASE, { enemy: e, phase: ph });
        this._emit('phase', ph, e);
        if (e.onPhase) e.onPhase(ph, e);
      }
    }
    if (e.hp <= 0) {
      this.kill(e);
      return true;
    }
    return false;
  }

  kill(e) {
    if (e.dead) return;
    e.dead = true;
    e.hp = 0;
    this.root.remove(e.group);
    const i = this.list.indexOf(e);
    if (i >= 0) this.list.splice(i, 1);
    _a.set(e.pos.x, e.pos.y + (e.def.fly ? 0 : e.height * 0.5), e.pos.z);
    if (G.fx) {
      G.fx.explosion(_a, e.type === 'heavy' || e.type === 'boss_volfart' ? 4 : 1.6);
      G.fx.debris(_a, e.type === 'heavy' ? 14 : 7, 'brass');
    }
    if (G.audio) G.audio.play(e.def.death || 'automaton_break', { pos: e.pos });
    const c = e.def.cogs;
    if (c[1] > 0 && G.story) G.story.give('cogs', c[0] + Math.floor(Math.random() * (c[1] - c[0] + 1)));
    bus.emit(EV.ENEMY_DEAD, { enemy: e, pos: e.pos.clone() });
    this._emit('dead', e);
    if (e.onDeath) e.onDeath(e);
  }

  killAll() {
    for (const e of this.list.slice()) this.kill(e);
  }

  clear() {
    for (const e of this.list) {
      e.dead = true;
      this.root.remove(e.group);
    }
    this.list.length = 0;
  }

  _box(e, out) {
    const r = e.radius;
    if (e.def.fly) out.min = [e.pos.x - r, e.pos.y - r * 0.7, e.pos.z - r], out.max = [e.pos.x + r, e.pos.y + r * 0.7, e.pos.z + r];
    else out.min = [e.pos.x - r, e.pos.y, e.pos.z - r], out.max = [e.pos.x + r, e.pos.y + e.height, e.pos.z + r];
    return out;
  }

  raycast(origin, dir, maxDist) {
    let best = null;
    let bd = maxDist;
    for (const e of this.list) {
      if (e.dead || e.dormant) continue;
      this._box(e, _bx);
      const t = rayBox(origin, dir, _bx.min, _bx.max, bd);
      if (t >= 0 && t < bd) {
        bd = t;
        best = e;
      }
    }
    return best ? { enemy: best, dist: bd, point: new THREE.Vector3(origin.x + dir.x * bd, origin.y + dir.y * bd, origin.z + dir.z * bd) } : null;
  }

  raycastAll(origin, dir, maxDist) {
    const out = [];
    for (const e of this.list) {
      if (e.dead || e.dormant) continue;
      this._box(e, _bx);
      const t = rayBox(origin, dir, _bx.min, _bx.max, maxDist);
      if (t >= 0) out.push({ enemy: e, dist: t, point: new THREE.Vector3(origin.x + dir.x * t, origin.y + dir.y * t, origin.z + dir.z * t) });
    }
    return out.sort((a, b) => a.dist - b.dist);
  }

  nearestInCone(origin, dir, range, minDot) {
    let best = null;
    let bd = range;
    for (const e of this.list) {
      if (e.dead || e.dormant) continue;
      _a.set(e.pos.x - origin.x, e.pos.y + (e.def.fly ? 0 : e.height * 0.6) - origin.y, e.pos.z - origin.z);
      const d = _a.length();
      if (d > bd) continue;
      if (d > 0.5 && _a.dot(dir) / d < minDot) continue;
      bd = d;
      best = e;
    }
    return best;
  }

  chainTargets(origin, dir, range, n) {
    const first = this.nearestInCone(origin, dir, range, 0.55);
    if (!first) return [];
    const out = [first];
    let cur = first;
    while (out.length < n) {
      let best = null;
      let bd = 7;
      for (const e of this.list) {
        if (e.dead || e.dormant || out.includes(e)) continue;
        const d = e.pos.distanceTo(cur.pos);
        if (d < bd) {
          bd = d;
          best = e;
        }
      }
      if (!best) break;
      out.push(best);
      cur = best;
    }
    return out;
  }

  hitSegment(pos, dir, len, radius) {
    for (const e of this.list) {
      if (e.dead || e.dormant) continue;
      this._box(e, _bx);
      const t = rayBox(pos, dir, [_bx.min[0] - radius, _bx.min[1] - radius, _bx.min[2] - radius], [_bx.max[0] + radius, _bx.max[1] + radius, _bx.max[2] + radius], len);
      if (t >= 0) return { enemy: e, point: new THREE.Vector3(pos.x + dir.x * t, pos.y + dir.y * t, pos.z + dir.z * t) };
    }
    return null;
  }
}

const _bx = { min: [0, 0, 0], max: [0, 0, 0] };
