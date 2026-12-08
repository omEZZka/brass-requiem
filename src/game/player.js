import * as THREE from 'three';
import { G, bus, EV } from '../core/globals.js';
import { clamp, damp, approach, noise1 } from '../core/mathutil.js';

const DIFF = { easy: 0.6, normal: 1, hard: 1.5 };

export class Player {
  constructor() {
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.yaw = 0;
    this.pitch = 0;
    this.radius = 0.35;
    this.height = 1.8;
    this.stepHeight = 0.45;
    this.eyeHeight = 1.62;
    this.curEye = 1.62;
    this.crouched = false;
    this.onGround = false;
    this.wasGround = false;
    this.hitWall = false;
    this.health = 100;
    this.maxHealth = 100;
    this.stamina = 1;
    this.alive = true;
    this.lanternOn = false;
    this.lantern = null;
    this.bobPhase = 0;
    this.bobAmt = 0;
    this.stepDist = 0;
    this.landDip = 0;
    this.coyote = 0;
    this.shake = 0;
    this.hurtTimer = 0;
    this.speedWalk = 4.3;
    this.speedSprint = 6.6;
    this.speedCrouch = 2.1;
    this.jumpSpeed = 5.4;
    this.gravity = 18;
    this.blockInput = false;
    this._eye = new THREE.Vector3();
    this._fwd = new THREE.Vector3();
  }

  spawn(pos, yaw = 0) {
    this.pos.copy(pos);
    this.vel.set(0, 0, 0);
    this.yaw = yaw;
    this.pitch = 0;
    this.alive = true;
    this.crouched = false;
    this.height = 1.8;
    this.curEye = this.eyeHeight;
    this.stamina = 1;
    this.bobAmt = 0;
    this.landDip = 0;
    this.shake = 0;
    if (this.health <= 0) this.health = this.maxHealth;
    bus.emit(EV.PLAYER_SPAWN, {});
  }

  getEye(out) {
    return out.set(this.pos.x, this.pos.y + this.curEye, this.pos.z);
  }

  getForward(out) {
    const cp = Math.cos(this.pitch);
    return out.set(-Math.sin(this.yaw) * cp, Math.sin(this.pitch), -Math.cos(this.yaw) * cp);
  }

  get speedMult() {
    const up = G.story && G.story.upgrades ? G.story.upgrades.up_speed || 0 : 0;
    return 1 + up * 0.08;
  }

  update(dt) {
    const inp = G.input;
    const cam = G.camera;
    const active = G.state === 'playing' && this.alive && !this.blockInput;
    if (active) {
      this.yaw -= inp.lookDX;
      this.pitch = clamp(this.pitch - inp.lookDY, -1.5, 1.5);
      if (inp.pressed('lantern')) this.toggleLantern();
    }
    const mx = active ? inp.move.x : 0;
    const my = active ? inp.move.y : 0;
    this.crouched = active && inp.down('crouch');
    const moving = Math.hypot(mx, my) > 0.1;
    const wantSprint = active && inp.down('sprint') && my > 0.1 && !this.crouched && this.stamina > 0.02;
    if (wantSprint && moving) this.stamina = Math.max(0, this.stamina - dt * 0.22);
    else this.stamina = Math.min(1, this.stamina + dt * 0.3);
    const base = this.crouched ? this.speedCrouch : wantSprint ? this.speedSprint : this.speedWalk;
    const speed = base * this.speedMult;
    const s = Math.sin(this.yaw);
    const c = Math.cos(this.yaw);
    const wx = (-s * my + c * mx) * speed;
    const wz = (-c * my - s * mx) * speed;
    const accel = this.onGround ? 16 : 5;
    this.vel.x = damp(this.vel.x, wx, accel, dt);
    this.vel.z = damp(this.vel.z, wz, accel, dt);
    if (this.onGround) this.coyote = 0.1;
    else this.coyote = Math.max(0, this.coyote - dt);
    if (active && inp.pressed('jump') && this.coyote > 0 && !this.crouched) {
      this.vel.y = this.jumpSpeed;
      this.coyote = 0;
      this.onGround = false;
      bus.emit(EV.PLAYER_JUMP, {});
      if (G.audio) G.audio.play('jump');
    }
    const th = this.crouched ? 1.15 : 1.8;
    this.height = approach(this.height, th, dt * 4);
    this.curEye = approach(this.curEye, this.crouched ? 1.0 : this.eyeHeight, dt * 4);
    this.vel.y = Math.max(-30, this.vel.y - this.gravity * dt);
    const wasGround = this.onGround;
    const fall = this.vel.y;
    G.physics.moveCharacter(this, dt);
    if (!wasGround && this.onGround) {
      bus.emit(EV.PLAYER_LAND, { speed: -fall });
      this.landDip = Math.min(0.14, -fall * 0.014);
      if (G.audio) G.audio.play('land', { volume: clamp(-fall / 8, 0.2, 1) });
    }
    const hv = Math.hypot(this.vel.x, this.vel.z);
    const bobOn = !(G.settings && G.settings.get('headBob') === false);
    if (this.onGround && hv > 0.4) {
      this.stepDist += hv * dt;
      const stride = wantSprint ? 2.2 : this.crouched ? 1.5 : 1.8;
      if (this.stepDist > stride) {
        this.stepDist = 0;
        const surf = G.physics.surfaceBelow(this.pos);
        bus.emit(EV.PLAYER_STEP, { surface: surf, pos: this.pos });
        if (G.audio) G.audio.play('step_' + (surf || 'stone'), { pos: this.pos, volume: this.crouched ? 0.25 : 0.6 });
      }
      this.bobPhase += hv * dt * 2.1;
      this.bobAmt = damp(this.bobAmt, bobOn ? 1 : 0, 6, dt);
    } else this.bobAmt = damp(this.bobAmt, 0, 6, dt);
    this.landDip = damp(this.landDip, 0, 8, dt);
    this.shake = damp(this.shake, 0, 6, dt);
    const bobY = Math.sin(this.bobPhase * 2) * 0.028 * this.bobAmt;
    const bobX = Math.cos(this.bobPhase) * 0.018 * this.bobAmt;
    const sh = this.shake * 0.05;
    const t = G.realTime * 37;
    cam.position.set(this.pos.x + c * bobX + Math.sin(t) * sh, this.pos.y + this.curEye + bobY - this.landDip, this.pos.z - s * bobX + Math.cos(t * 1.3) * sh);
    cam.rotation.set(this.pitch, this.yaw, Math.sin(this.bobPhase) * 0.004 * this.bobAmt + Math.sin(t * 1.7) * sh * 0.3);
    this.updateLantern(dt);
    this.hurtTimer = Math.max(0, this.hurtTimer - dt);
  }

  toggleLantern() {
    this.lanternOn = !this.lanternOn;
    if (G.audio) G.audio.play('ui_click', { pitch: 0.7 });
  }

  updateLantern(dt) {
    if (!this.lantern) {
      const l = new THREE.SpotLight(0xffd6a0, 140, 26, 0.46, 0.55, 1.4);
      l.position.set(0.18, -0.16, 0.05);
      l.target.position.set(0, -0.05, -1);
      G.camera.add(l);
      G.camera.add(l.target);
      this.lantern = l;
    }
    const target = this.lanternOn ? 1 : 0;
    this._lamp = damp(this._lamp ?? 0, target, 10, dt);
    this.lantern.intensity = 140 * this._lamp * (0.94 + 0.06 * noise1(G.realTime * 9, 3));
    this.lantern.visible = this._lamp > 0.01;
  }

  damage(amount, sourcePos = null, kind = 'hit') {
    if (!this.alive || G.god) return;
    const diff = (G.settings && G.settings.get('difficulty')) || 'normal';
    amount *= DIFF[diff] ?? 1;
    this.health -= amount;
    this.shake = Math.min(1, this.shake + amount / 40);
    this.hurtTimer = 0.4;
    bus.emit(EV.PLAYER_DAMAGE, { amount, source: sourcePos, kind });
    if (G.audio) G.audio.play('hurt');
    if (this.health <= 0) this.kill();
  }

  heal(amount) {
    if (!this.alive) return;
    this.health = Math.min(this.maxHealth, this.health + amount);
    bus.emit(EV.PLAYER_HEAL, { amount });
  }

  kill() {
    if (!this.alive) return;
    this.alive = false;
    this.health = 0;
    if (G.audio) G.audio.play('death');
    bus.emit(EV.PLAYER_DEAD, {});
  }

  addShake(amount) {
    this.shake = Math.min(1, this.shake + amount);
  }
}
