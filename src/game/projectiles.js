import * as THREE from 'three';
import { G, bus, EV } from '../core/globals.js';

const _d = new THREE.Vector3();
const _p = new THREE.Vector3();
const _c = new THREE.Vector3();
const N = 48;

export class Projectiles {
  constructor() {
    this.pool = [];
    this.group = new THREE.Group();
    this.group.name = 'projectiles';
    this.geo = null;
    for (let i = 0; i < N; i++) {
      this.pool.push({ active: false, kind: 'bolt', pos: new THREE.Vector3(), vel: new THREE.Vector3(), origin: new THREE.Vector3(), mesh: null, damage: 0, owner: 'enemy', radius: 0.1, gravity: 0, life: 0, explosion: 0, bounces: 0, trail: 0 });
    }
  }

  _init() {
    if (this.geo) return;
    if (G.scene && !this.group.parent) G.scene.add(this.group);
    this.geo = { rivet: new THREE.CylinderGeometry(0.012, 0.012, 0.14, 6), ball: new THREE.SphereGeometry(1, 10, 8) };
    this.geo.rivet.rotateX(Math.PI / 2);
    this.mats = {
      rivet: new THREE.MeshStandardMaterial({ color: 0xd8c9a0, metalness: 1, roughness: 0.3 }),
      bolt: G.mats.get('glow_amber'),
      cannon: G.mats.get('iron'),
      grenade: G.mats.get('iron'),
    };
  }

  spawn(desc) {
    this._init();
    const p = this.pool.find((x) => !x.active);
    if (!p) return null;
    p.active = true;
    p.kind = desc.kind || 'bolt';
    p.pos.copy(desc.pos);
    p.origin.copy(desc.pos);
    p.vel.copy(desc.dir).normalize().multiplyScalar(desc.speed || 20);
    p.damage = desc.damage || 10;
    p.owner = desc.owner || 'enemy';
    p.radius = desc.radius ?? 0.1;
    p.gravity = desc.gravity || 0;
    p.life = desc.life || 4;
    p.explosion = desc.explosion || 0;
    p.bounces = 0;
    p.trail = 0;
    if (!p.mesh) {
      p.mesh = new THREE.Mesh(this.geo.ball, this.mats.bolt);
      this.group.add(p.mesh);
    }
    p.mesh.visible = true;
    if (p.kind === 'rivet') {
      p.mesh.geometry = this.geo.rivet;
      p.mesh.material = this.mats.rivet;
      p.mesh.scale.setScalar(1);
    } else {
      p.mesh.geometry = this.geo.ball;
      p.mesh.material = this.mats[p.kind] || this.mats.bolt;
      p.mesh.scale.setScalar(p.radius);
    }
    p.mesh.position.copy(p.pos);
    return p;
  }

  kill(p) {
    p.active = false;
    if (p.mesh) p.mesh.visible = false;
  }

  explode(p, at) {
    const r = p.explosion;
    if (G.fx) G.fx.explosion(at, r);
    if (G.audio) G.audio.play(r > 4 ? 'explosion_big' : 'explosion', { pos: at });
    const dist = at.distanceTo(G.camera.position);
    if (G.game) G.game.addShake(Math.max(0, 0.9 - dist / 18), 0.5);
    if (G.enemies) {
      for (const e of G.enemies.list.slice()) {
        if (e.dead) continue;
        _c.copy(e.pos);
        _c.y += 1;
        const d = _c.distanceTo(at);
        if (d < r + 0.5) G.enemies.damage(e, p.damage * (1 - 0.6 * (d / r)), _c, _d.subVectors(_c, at).normalize(), { explosive: true });
      }
    }
    const pl = G.player;
    _c.set(pl.pos.x, pl.pos.y + 0.9, pl.pos.z);
    const dp = _c.distanceTo(at);
    if (dp < r + 0.4 && pl.alive) pl.damage(p.damage * (p.owner === 'player' ? 0.4 : 1) * (1 - 0.6 * (dp / r)), at, 'explosion');
    bus.emit(EV.FX_EXPLOSION, { pos: at.clone(), radius: r });
    this.kill(p);
  }

  update(dt) {
    if (!this.geo) return;
    const pl = G.player;
    for (const p of this.pool) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        if (p.explosion) this.explode(p, p.pos);
        else this.kill(p);
        continue;
      }
      p.vel.y -= p.gravity * dt;
      const step = p.vel.length() * dt;
      _d.copy(p.vel).normalize();
      let done = false;
      const hit = G.physics.raycast(p.pos, _d, step + p.radius, 'bullets');
      const reach = hit ? Math.min(step, hit.dist) : step;
      if (p.owner === 'player') {
        const e = G.enemies && G.enemies.hitSegment ? G.enemies.hitSegment(p.pos, _d, reach, p.radius) : null;
        if (e) {
          if (p.explosion) this.explode(p, e.point);
          else {
            G.enemies.damage(e.enemy, p.damage, e.point, _d);
            this.kill(p);
          }
          done = true;
        }
      } else if (pl.alive) {
        _c.set(pl.pos.x, pl.pos.y + pl.height * 0.55, pl.pos.z);
        _p.subVectors(_c, p.pos);
        const t = Math.max(0, Math.min(reach, _p.dot(_d)));
        _p.copy(p.pos).addScaledVector(_d, t);
        if (_p.distanceTo(_c) < 0.45 + p.radius) {
          if (p.explosion) this.explode(p, _p);
          else {
            pl.damage(p.damage, p.origin, 'shot');
            this.kill(p);
          }
          done = true;
        }
      }
      if (!done && hit) {
        if (p.kind === 'grenade' && p.bounces < 2 && hit.normal.y > 0.4) {
          p.bounces++;
          p.vel.addScaledVector(hit.normal, -1.5 * p.vel.dot(hit.normal)).multiplyScalar(0.45);
          p.pos.copy(hit.point).addScaledVector(hit.normal, p.radius + 0.01);
          if (G.audio) G.audio.play('grenade_bounce', { pos: p.pos });
        } else if (p.explosion) {
          this.explode(p, hit.point);
          done = true;
        } else {
          if (G.fx) G.fx.impact(hit.point, hit.normal, hit.collider.surface);
          if (G.audio) G.audio.play(p.owner === 'enemy' ? 'ricochet' : 'impact_metal', { pos: hit.point, volume: 0.5 });
          this.kill(p);
          done = true;
        }
      }
      if (done) continue;
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);
      if (p.kind === 'rivet') p.mesh.lookAt(_p.copy(p.pos).add(p.vel));
      else if (G.particles && (p.kind === 'bolt' || p.kind === 'cannon')) {
        p.trail += dt * 40;
        while (p.trail >= 1) {
          p.trail -= 1;
          G.particles.emit({ pos: p.pos, count: 1, life: [0.15, 0.3], size: [0.08, 0.16], speed: [0, 0.3], color: [p.kind === 'bolt' ? 0xffb347 : 0xff6a1a, 0x331100], alpha: [0.8, 0], kind: 'ember' });
        }
      }
    }
  }

  clear() {
    for (const p of this.pool) this.kill(p);
  }
}
