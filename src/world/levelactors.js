import * as THREE from 'three';
import { G } from '../core/globals.js';
import { easeInOut, lerp } from '../core/mathutil.js';

const _eye = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _look = new THREE.Vector3();

export function inBox(p, min, max) {
  return p.x >= min[0] && p.x <= max[0] && p.y >= min[1] - 0.3 && p.y <= max[1] + 0.3 && p.z >= min[2] && p.z <= max[2];
}

export function addNPC(o) {
  const look = typeof o.look === 'string' ? G.npcs.looks[o.look] : o.look || {};
  const g = G.npcs.create(look, { mats: G.mats });
  g.position.set(o.x, o.y || 0, o.z);
  g.rotation.y = o.yaw || 0;
  this.root.add(g);
  const n = { id: o.id, g, name: o.name || '', talk: o.talk, talking: false };
  this.npcs.push(n);
  if (o.noTalk) return n;
  this.interactables.push({
    pos: new THREE.Vector3(o.x, (o.y || 0) + 1.4, o.z),
    r: 2.7,
    prompt: () => `Поговорить: ${n.name}`,
    use: () => {
      const d = n.talk ? n.talk(this.L) : null;
      if (!d) return;
      n.talking = true;
      G.story.startDialogue(d, o.id).then(() => {
        n.talking = false;
      });
    },
  });
  return n;
}

export function updateNPCs(dt) {
  const pp = G.player.pos;
  for (const n of this.npcs) if (n.g.userData.update) n.g.userData.update(dt, pp, n.talking);
}

export function spawnEnemy(type, o = {}) {
  const e = G.enemies.spawn(type, {
    ...o,
    onDeath: (en) => {
      if (o.onDeath) o.onDeath(this.L, en);
      this.onEnemyDead(en, o.group);
    },
  });
  if (e && o.group) (this.groups[o.group] || (this.groups[o.group] = [])).push(e);
  return e;
}

export function addEncounter(o) {
  const enc = { ...o, state: 0, alive: 0, wave: -1 };
  this.encounters.push(enc);
  this.triggers.push({ min: o.trigger.min, max: o.trigger.max, once: true, fired: false, inside: false, onEnter: () => this.startEncounter(enc) });
  return enc;
}

export function startEncounter(enc) {
  if (enc.state !== 0) return;
  enc.state = 1;
  for (const id of enc.lock || []) {
    this.setDoor(id, false);
    this.lockDoor(id, true);
  }
  if (G.music) G.music.setMood(enc.music || 'combat');
  this.spawnWave(enc, 0);
}

function spawnWave(enc, i) {
  const list = [...(i === 0 ? enc.spawns || [] : []), ...((enc.waves || [])[i] || [])];
  for (const s of list) {
    const e = this.spawnEnemy(s.type, { ...s, group: enc.id });
    if (e) enc.alive++;
  }
  if (!list.length) endEncounter.call(this, enc);
}

function endEncounter(enc) {
  enc.state = 2;
  for (const id of enc.lock || []) this.lockDoor(id, false);
  if (G.music) G.music.setMood(this.def.music || 'explore');
  if (enc.onClear) enc.onClear(this.L);
}

export function onEnemyDead(en, group) {
  for (const enc of this.encounters) {
    if (enc.id !== group || enc.state !== 1) continue;
    enc.alive--;
    if (enc.alive > 0) continue;
    enc.wave++;
    if (enc.wave < (enc.waves || []).length) spawnWave.call(this, enc, enc.wave);
    else endEncounter.call(this, enc);
  }
}

export function startCutscene(id) {
  const cs = this.cutscenes.get(id);
  if (!cs || this.cut) return false;
  this.cut = { cs, i: -1, t: 0, dur: 1 };
  if (G.game) G.game.setState('cutscene');
  if (G.ui && G.ui.hud) G.ui.hud.setVisible(false);
  nextShot.call(this);
  return true;
}

function nextShot() {
  const c = this.cut;
  c.i++;
  if (c.i >= c.cs.shots.length) {
    endCutscene.call(this);
    return;
  }
  const s = c.cs.shots[c.i];
  c.t = 0;
  c.dur = s.time || 4;
  if (s.text && G.ui && G.ui.subtitle) G.ui.subtitle(s.speaker || '', s.text, c.dur);
}

function endCutscene() {
  const c = this.cut;
  if (!c) return;
  this.cut = null;
  if (G.ui && G.ui.hud) G.ui.hud.setVisible(true);
  if (G.game) G.game.setState('playing');
  if (c.cs.onEnd) c.cs.onEnd(this.L);
}

export function updateCutscene(dt) {
  const c = this.cut;
  if (!c) return;
  const inp = G.input;
  if (c.cs.skippable !== false && inp && (inp.pressed('interact') || inp.pressed('jump') || inp.pressed('pause'))) {
    endCutscene.call(this);
    return;
  }
  const s = c.cs.shots[c.i];
  c.t += dt;
  const k = easeInOut(Math.min(1, c.t / c.dur));
  const to = s.to || s.from;
  const lf = s.lookFrom || s.lookTo || s.from;
  const lt = s.lookTo || s.lookFrom || to;
  G.camera.position.set(lerp(s.from[0], to[0], k), lerp(s.from[1], to[1], k), lerp(s.from[2], to[2], k));
  G.camera.lookAt(_look.set(lerp(lf[0], lt[0], k), lerp(lf[1], lt[1], k), lerp(lf[2], lt[2], k)));
  if (c.t >= c.dur) nextShot.call(this);
}

export function addZone(name, o) {
  this.zones.push({ name, min: o.min, max: o.max, title: o.title || name, seen: false, inside: false });
}

export function updateZones() {
  const pp = G.player.pos;
  for (const z of this.zones) {
    const inside = inBox(pp, z.min, z.max);
    if (inside && !z.inside) {
      if (!z.seen) {
        z.seen = true;
        if (G.game) G.game.checkpoint();
      }
      if (G.ui && G.ui.zoneTitle) G.ui.zoneTitle(z.title);
    }
    z.inside = inside;
  }
  for (const z of this.soundZones) {
    const inside = inBox(pp, z.min, z.max);
    if (inside && !z.active && G.audio) G.audio.setAmbience(z.ambience || []);
    z.active = inside;
  }
}

export function updateTriggers() {
  const pp = G.player.pos;
  for (const t of this.triggers) {
    if (t.fired && t.once) continue;
    const inside = inBox(pp, t.min, t.max);
    if (inside && !t.inside) {
      t.fired = true;
      if (t.onEnter) t.onEnter(this.L);
    } else if (!inside && t.inside && t.onExit) t.onExit(this.L);
    t.inside = inside;
  }
}

const EMIT = {
  steam: (e) => G.particles.steam(e.pos, [e.dir.x, e.dir.y, e.dir.z], 1, e.spread),
  smoke: (e) => G.particles.smoke(e.pos, [e.dir.x, e.dir.y, e.dir.z], 1),
  sparks: (e) => G.particles.sparks(e.pos, [e.dir.x, e.dir.y, e.dir.z], 3),
  embers: (e) => G.particles.embers(e.pos, [e.dir.x, e.dir.y, e.dir.z], 1),
  dust: (e) => G.particles.dust(e.pos, [e.dir.x, e.dir.y, e.dir.z], 1),
};

export function updateEmitters(dt) {
  const cam = G.camera.position;
  const dens = G.settings ? G.settings.get('particles') : 1;
  for (const e of this.emitters) {
    const dx = e.x - cam.x;
    const dy = e.y - cam.y;
    const dz = e.z - cam.z;
    if (dx * dx + dy * dy + dz * dz > 2025) continue;
    e.acc += e.rate * dt * 10 * dens;
    let guard = 0;
    while (e.acc >= 1 && guard++ < 6) {
      e.acc -= 1;
      const f = EMIT[e.type];
      if (f) f(e);
    }
    if (e.acc > 6) e.acc = 0;
  }
}

export function findFocus() {
  const p = G.player;
  p.getEye(_eye);
  p.getForward(_fwd);
  let best = null;
  let bd = 1e9;
  let text = null;
  for (const it of this.interactables) {
    const dx = it.pos.x - _eye.x;
    const dy = it.pos.y - _eye.y;
    const dz = it.pos.z - _eye.z;
    const d = Math.hypot(dx, dy, dz);
    if (d > it.r) continue;
    const dot = (dx * _fwd.x + dy * _fwd.y + dz * _fwd.z) / (d || 1);
    if (dot < 0.4 && d > 1.2) continue;
    const pr = it.prompt();
    if (!pr) continue;
    if (d < bd) {
      bd = d;
      best = it;
      text = pr;
    }
  }
  this.focus = best;
  this.prompt = best ? text : null;
  if (best && G.input.pressed('interact')) best.use();
}
