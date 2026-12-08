import * as THREE from 'three';
import { G } from '../core/globals.js';
import { damp, dampAngle, clamp } from '../core/mathutil.js';

const _v = new THREE.Vector3();
const _d = new THREE.Vector3();
const _o = new THREE.Vector3();
const _p = new THREE.Vector3();

function shoot(e, kind, speed, dmg, explosion, dy = 0.6, radius = 0.1) {
  const pl = G.player;
  _o.set(e.pos.x + Math.sin(e.yaw) * (e.radius + 0.3), e.pos.y + (e.def.fly ? -0.1 : e.height * dy), e.pos.z + Math.cos(e.yaw) * (e.radius + 0.3));
  _d.set(pl.pos.x - _o.x, pl.pos.y + pl.curEye * 0.75 - _o.y, pl.pos.z - _o.z).normalize();
  G.projectiles.spawn({ kind, pos: _o, dir: _d, speed, damage: dmg, owner: 'enemy', radius, gravity: kind === 'cannon' ? 3 : 0, life: 4, explosion });
}

function idle(sys, e, dt) {
  if (e.patrol && e.patrol.length) {
    const p = e.patrol[e.patrolI % e.patrol.length];
    if (sys.moveTo(e, p[0], e.pos.y, p[1], e.def.speed * 0.45, dt) < 0.6) e.patrolI++;
  } else {
    sys.stop(e, dt);
    e.yaw += Math.sin(e.t * 0.5) * dt * 0.3;
  }
}

function melee(sys, e, dt) {
  const pl = G.player;
  const d = Math.hypot(pl.pos.x - e.pos.x, pl.pos.z - e.pos.z);
  const dy = Math.abs(pl.pos.y - e.pos.y);
  if (e.wind > 0) {
    sys.stop(e, dt, pl.pos.x, pl.pos.z);
    e.wind -= dt;
    if (e.wind <= 0) {
      e.atkAnim = 1;
      if (d < e.def.range + 0.5 && dy < 2.2 && pl.alive) pl.damage(e.def.damage, e.pos, 'melee');
      e.attackT = e.def.cdr;
    }
    return;
  }
  if (e.see && d < e.def.range && dy < 2) {
    sys.stop(e, dt, pl.pos.x, pl.pos.z);
    if (e.attackT <= 0) {
      e.wind = e.def.wind;
      if (G.audio) G.audio.play(e.def.attack || 'guard_attack', { pos: e.pos, volume: 0.5, pitch: 1.2 });
    }
  } else if (e.see || e.lostT < 3) {
    sys.moveTo(e, e.see ? pl.pos.x : e.lastSeen.x, e.lastSeen.y, e.see ? pl.pos.z : e.lastSeen.z, e.def.speed, dt);
  } else idle(sys, e, dt);
}

function hoverY(sys, e, dt) {
  const fy = sys.nav ? sys.nav.heightAt(e.pos.x, e.pos.z, e.pos.y - e.def.fly) : null;
  const ty = (fy ?? e.pos.y - e.def.fly) + e.def.fly + Math.sin(e.t * 1.7) * 0.25;
  e.pos.y = damp(e.pos.y, ty, 3, dt);
}

function drone(sys, e, dt) {
  const pl = G.player;
  const def = e.def;
  if (!e.alerted) {
    e.vel.x = damp(e.vel.x, 0, 3, dt);
    e.vel.z = damp(e.vel.z, 0, 3, dt);
    hoverY(sys, e, dt);
    return;
  }
  const tx = e.see ? pl.pos.x : e.lastSeen.x;
  const tz = e.see ? pl.pos.z : e.lastSeen.z;
  let dx = e.pos.x - tx;
  let dz = e.pos.z - tz;
  const d = Math.hypot(dx, dz) || 1;
  dx /= d;
  dz /= d;
  const k = (d - 8) * 0.8;
  let vx = dx * k - dz * e.strafe * 2.2;
  let vz = dz * k + dx * e.strafe * 2.2;
  if (Math.random() < dt * 0.3) e.strafe = -e.strafe;
  const sp = Math.hypot(vx, vz);
  if (sp > def.speed) {
    vx *= def.speed / sp;
    vz *= def.speed / sp;
  }
  if (e.see && d < def.range && e.attackT <= 0 && e.wind <= 0) e.wind = def.wind;
  if (e.wind > 0) {
    e.wind -= dt;
    vx *= 0.3;
    vz *= 0.3;
    if (e.wind <= 0) {
      e.attackT = def.cdr;
      e.atkAnim = 1;
      shoot(e, 'bolt', 17, def.damage, 0, 0, 0.1);
      if (G.audio) G.audio.play('drone_shot', { pos: e.pos });
    }
  }
  e.vel.x = damp(e.vel.x, vx, 4, dt);
  e.vel.z = damp(e.vel.z, vz, 4, dt);
  e.yaw = dampAngle(e.yaw, Math.atan2(tx - e.pos.x, tz - e.pos.z), 6, dt);
  const nx = e.pos.x + e.vel.x * dt;
  const nz = e.pos.z + e.vel.z * dt;
  if (!G.physics.overlap([nx - 0.4, e.pos.y - 0.3, nz - 0.4], [nx + 0.4, e.pos.y + 0.3, nz + 0.4], 'solid')) {
    e.pos.x = nx;
    e.pos.z = nz;
  } else {
    e.strafe = -e.strafe;
    e.vel.x *= -0.3;
    e.vel.z *= -0.3;
  }
  hoverY(sys, e, dt);
}

function heavy(sys, e, dt) {
  const pl = G.player;
  const def = e.def;
  if (!e.alerted) {
    idle(sys, e, dt);
    return;
  }
  const d = Math.hypot(pl.pos.x - e.pos.x, pl.pos.z - e.pos.z);
  if (e.wind > 0) {
    sys.stop(e, dt, pl.pos.x, pl.pos.z);
    e.wind -= dt;
    if (e.wind <= 0) {
      e.atkAnim = 1;
      if (e.slam) {
        if (G.fx) G.fx.explosion([e.pos.x + Math.sin(e.yaw) * 1.6, e.pos.y + 0.2, e.pos.z + Math.cos(e.yaw) * 1.6], 2.2);
        if (G.audio) G.audio.play('heavy_slam', { pos: e.pos });
        if (d < def.range + 0.8 && pl.alive) pl.damage(def.damage, e.pos, 'melee');
        if (G.game) G.game.addShake(0.5, 0.4);
        e.attackT = def.cdr;
        e.slam = false;
      } else {
        shoot(e, 'cannon', 13, def.cannon, 3, 0.75, 0.2);
        if (G.audio) G.audio.play('heavy_cannon', { pos: e.pos });
        e.cdr2 = def.cdr2;
      }
    }
    return;
  }
  if (e.see && d < def.range) {
    sys.stop(e, dt, pl.pos.x, pl.pos.z);
    if (e.attackT <= 0) {
      e.wind = def.wind;
      e.slam = true;
    }
  } else if (e.see && d < 16 && e.cdr2 <= 0) {
    sys.stop(e, dt, pl.pos.x, pl.pos.z);
    e.wind = 0.5;
    e.slam = false;
  } else if (e.see || e.lostT < 3) {
    sys.moveTo(e, e.see ? pl.pos.x : e.lastSeen.x, e.lastSeen.y, e.see ? pl.pos.z : e.lastSeen.z, def.speed, dt);
  } else idle(sys, e, dt);
  e.stepT -= dt;
  if (e.moveAmt > 0.3 && e.stepT <= 0) {
    e.stepT = 0.55;
    if (G.audio) G.audio.play('heavy_step', { pos: e.pos });
  }
}

function blink(sys, e) {
  const pl = G.player;
  _o.set(e.pos.x, e.pos.y + 1.2, e.pos.z);
  for (let i = 0; i < 8; i++) {
    const a = Math.random() * Math.PI * 2;
    const x = pl.pos.x + Math.cos(a) * 9;
    const z = pl.pos.z + Math.sin(a) * 9;
    const y = sys.nav ? sys.nav.heightAt(x, z, pl.pos.y) : pl.pos.y;
    if (y === null) continue;
    if (!G.physics.lineOfSight(_o, _v.set(x, y + 1.2, z))) continue;
    e.pos.set(x, y, z);
    e.vel.set(0, 0, 0);
    if (G.fx) G.fx.lightning(_o, _v);
    if (G.audio) G.audio.play('boss_teleport', { pos: e.pos });
    return;
  }
}

function boss(sys, e, dt) {
  const pl = G.player;
  const def = e.def;
  if (!e.alerted) {
    sys.stop(e, dt, pl.pos.x, pl.pos.z);
    return;
  }
  const d = Math.hypot(pl.pos.x - e.pos.x, pl.pos.z - e.pos.z);
  e.blinkT -= dt;
  e.beamT -= dt;
  if (e.blinkT <= 0 && e.phase >= 2 && d < 5) {
    blink(sys, e);
    e.blinkT = 4;
    return;
  }
  if (e.beam > 0) {
    e.beam -= dt;
    sys.stop(e, dt, pl.pos.x, pl.pos.z);
    if (G.postfx) G.postfx.setTimeWarp(0.6);
    if (e.beam <= 0) {
      _o.set(e.pos.x + Math.sin(e.yaw) * 0.9, e.pos.y + def.height * 0.72, e.pos.z + Math.cos(e.yaw) * 0.9);
      _d.set(Math.sin(e.yaw), 0, Math.cos(e.yaw));
      const hit = G.physics.raycast(_o, _d, 30, 'bullets');
      const len = hit ? hit.dist : 30;
      _p.copy(_o).addScaledVector(_d, len);
      if (G.fx) G.fx.beam(_o, _p, 0x9fe8ff, 0.12);
      _v.set(pl.pos.x - _o.x, pl.pos.y + 1 - _o.y, pl.pos.z - _o.z);
      const t = clamp(_v.dot(_d), 0, len);
      _v.add(_o);
      if (_p.copy(_o).addScaledVector(_d, t).distanceTo(_v) < 0.9) pl.damage(25, e.pos, 'beam');
      if (G.audio) G.audio.play('boss_beam', { pos: e.pos });
      if (G.postfx) G.postfx.setTimeWarp(0);
      e.beamT = e.phase === 3 ? 4 : 6;
    }
    return;
  }
  if (e.phase === 3 && e.beamT <= 0 && e.see) {
    e.beam = 0.9;
    e.wind = 0;
    if (G.audio) G.audio.play('aether_charge', { pos: e.pos });
    return;
  }
  if (e.wind > 0) {
    sys.stop(e, dt, pl.pos.x, pl.pos.z);
    e.wind -= dt;
    if (e.wind <= 0) {
      e.atkAnim = 1;
      if (e.slam) {
        if (d < def.range + 0.6 && pl.alive) pl.damage(def.damage, e.pos, 'melee');
        if (G.audio) G.audio.play('guard_attack', { pos: e.pos, pitch: 0.6 });
        e.attackT = def.cdr;
        e.slam = false;
      } else {
        shoot(e, 'bolt', 20 + e.phase * 2, 12, 0, 0.72, 0.12);
        e.burst--;
        if (e.burst > 0) e.wind = 0.16;
        else e.attackT = def.cdr;
      }
    }
    return;
  }
  if (e.see && d < def.range) {
    sys.stop(e, dt, pl.pos.x, pl.pos.z);
    if (e.attackT <= 0) {
      e.wind = def.wind;
      e.slam = true;
    }
  } else if (e.see && d < 18) {
    sys.stop(e, dt, pl.pos.x, pl.pos.z);
    if (e.attackT <= 0) {
      e.wind = 0.3;
      e.slam = false;
      e.burst = 2 + e.phase;
    }
  } else if (e.see || e.lostT < 3) {
    sys.moveTo(e, e.see ? pl.pos.x : e.lastSeen.x, e.lastSeen.y, e.see ? pl.pos.z : e.lastSeen.z, def.speed, dt);
  } else sys.stop(e, dt);
}

export function think(sys, e, dt) {
  const pl = G.player;
  const def = e.def;
  if (e.type === 'sentry') {
    sys.stop(e, dt, e.see ? pl.pos.x : e.lastSeen.x, e.see ? pl.pos.z : e.lastSeen.z);
    if (e.see && e.attackT <= 0) {
      e.attackT = def.cdr;
      e.atkAnim = 1;
      shoot(e, 'bolt', 26, def.damage, 0, 0.8, 0.08);
      if (G.audio) G.audio.play('sentry_shot', { pos: e.pos, volume: 0.6 });
    }
    return;
  }
  if (e.type === 'drone') return drone(sys, e, dt);
  if (e.type === 'heavy') return heavy(sys, e, dt);
  if (e.type === 'boss_volfart') return boss(sys, e, dt);
  if (!e.alerted) return idle(sys, e, dt);
  return melee(sys, e, dt);
}

export function animate(e, dt) {
  const m = e.model;
  const sp = Math.hypot(e.vel.x, e.vel.z);
  e.moveAmt = damp(e.moveAmt, Math.min(1, sp / Math.max(0.1, e.def.speed)), 8, dt);
  e.atkAnim = Math.max(0, e.atkAnim - dt * 3);
  const t = e.t;
  if (e.type === 'drone') {
    for (let i = 0; i < m.rotors.length; i++) m.rotors[i].rotation.y = t * 30 + i;
    m.group.rotation.z = clamp(-e.vel.x * 0.04, -0.3, 0.3);
    return;
  }
  if (e.type === 'sentry') {
    m.group.rotation.x = -Math.sin(e.atkAnim * Math.PI) * 0.06;
    return;
  }
  const k = e.type === 'hound' ? 14 : e.type === 'heavy' ? 5 : e.type === 'boss_volfart' ? 7 : 9;
  const a = Math.sin(t * k) * 0.55 * e.moveAmt;
  const L = m.legs;
  if (L) {
    if (L.length === 4) {
      L[0].rotation.x = a;
      L[3].rotation.x = a;
      L[1].rotation.x = -a;
      L[2].rotation.x = -a;
    } else {
      L[0].rotation.x = a;
      L[1].rotation.x = -a;
    }
  }
  if (m.armL) {
    m.armL.rotation.x = -a * 0.8;
    m.armR.rotation.x = (e.wind > 0 ? -1.9 : a * 0.8) + Math.sin(e.atkAnim * Math.PI) * 0.9;
  }
}
