import { G } from './globals.js';

export const ACTIONS = [
  'fire', 'alt', 'reload', 'jump', 'crouch', 'sprint', 'interact', 'lantern',
  'nextWeapon', 'prevWeapon', 'weapon1', 'weapon2', 'weapon3', 'weapon4', 'weapon5', 'journal', 'pause', 'map',
];

const BIND = {
  forward: ['KeyW', 'ArrowUp'],
  back: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  jump: ['Space'],
  crouch: ['ControlLeft', 'ControlRight', 'KeyC'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  interact: ['KeyE'],
  reload: ['KeyR'],
  lantern: ['KeyF'],
  nextWeapon: ['KeyQ'],
  prevWeapon: ['KeyZ'],
  weapon1: ['Digit1'],
  weapon2: ['Digit2'],
  weapon3: ['Digit3'],
  weapon4: ['Digit4'],
  weapon5: ['Digit5'],
  journal: ['Tab', 'KeyJ'],
  pause: ['Escape', 'KeyP'],
};
const KEY2ACT = {};
for (const a in BIND) for (const k of BIND[a]) KEY2ACT[k] = a;
const MOVE_KEYS = new Set(['forward', 'back', 'left', 'right']);

export class Input {
  constructor(dom) {
    this.dom = dom;
    this.keys = new Set();
    this.pressedSet = new Set();
    this.releasedSet = new Set();
    this.vactions = new Set();
    this.vpressed = new Set();
    this.vmove = { x: 0, y: 0 };
    this.move = { x: 0, y: 0 };
    this.lookDX = 0;
    this.lookDY = 0;
    this.sensitivity = 1;
    this.invertY = false;
    this.locked = false;
    this.enabled = true;
    this.touchMode = false;
    this.mouseDown = false;
    this.wheelDelta = 0;
    const w = globalThis;
    this._kd = (e) => {
      if (!this.enabled) return;
      const a = KEY2ACT[e.code];
      if (!a) return;
      if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow') || e.code === 'KeyQ') e.preventDefault?.();
      if (this.keys.has(a)) return;
      this.keys.add(a);
      this.pressedSet.add(a);
      if (G.state !== 'playing' && G.state !== 'paused') return;
    };
    this._ku = (e) => {
      const a = KEY2ACT[e.code];
      if (!a) return;
      this.keys.delete(a);
      this.releasedSet.add(a);
    };
    this._md = (e) => {
      if (!this.enabled || !this.touchMode) return;
      if (e.button === 0) this._press('fire');
      else if (e.button === 2) this._press('alt');
    };
    this._mu = (e) => {
      if (e.button === 0) this._release('fire');
      else if (e.button === 2) this._release('alt');
    };
    this._mm = (e) => {
      if (!this.locked || !this.enabled) return;
      this.lookDX += (e.movementX || 0) * 0.0022 * this.sensitivity;
      this.lookDY += (e.movementY || 0) * 0.0022 * this.sensitivity * (this.invertY ? -1 : 1);
    };
    this._wh = (e) => {
      if (!this.enabled) return;
      this.wheelDelta += Math.sign(e.deltaY || 0);
    };
    this._plc = () => {
      this.locked = w.document && w.document.pointerLockElement === this.dom;
    };
    this._ctx = (e) => e.preventDefault?.();
    w.addEventListener?.('keydown', this._kd);
    w.addEventListener?.('keyup', this._ku);
    w.addEventListener?.('mousedown', this._md);
    w.addEventListener?.('mouseup', this._mu);
    w.addEventListener?.('mousemove', this._mm);
    w.addEventListener?.('wheel', this._wh, { passive: true });
    w.addEventListener?.('contextmenu', this._ctx);
    w.document?.addEventListener?.('pointerlockchange', this._plc);
  }

  _press(a) {
    if (!this.vactions.has(a)) {
      this.vactions.add(a);
      this.vpressed.add(a);
    }
  }

  _release(a) {
    this.vactions.delete(a);
    this.releasedSet.add(a);
  }

  setVirtualMove(x, y) {
    this.vmove.x = x;
    this.vmove.y = y;
  }

  addVirtualLook(dx, dy) {
    this.lookDX += dx * this.sensitivity;
    this.lookDY += dy * this.sensitivity * (this.invertY ? -1 : 1);
  }

  setVirtualAction(name, down) {
    if (down) this._press(name);
    else this._release(name);
  }

  tapVirtual(name) {
    this._press(name);
    this._release(name);
    this.vpressed.add(name);
  }

  setSensitivity(v) {
    this.sensitivity = Math.max(0.1, Number(v) || 1);
  }

  setInvertY(b) {
    this.invertY = !!b;
  }

  setTouchMode(b) {
    this.touchMode = !!b;
  }

  requestLock() {
    if (this.touchMode) return;
    try {
      this.dom?.requestPointerLock?.();
    } catch {
      /* без Pointer Lock — мышь по холсту */
    }
  }

  exitLock() {
    try {
      w_exit();
    } catch {
      /* ничего */
    }
  }

  down(a) {
    return this.keys.has(a) || this.vactions.has(a);
  }

  pressed(a) {
    return this.pressedSet.has(a) || this.vpressed.has(a);
  }

  released(a) {
    return this.releasedSet.has(a);
  }

  update() {
    let x = 0;
    let y = 0;
    const k = this.keys;
    if (k.has('forward')) y += 1;
    if (k.has('back')) y -= 1;
    if (k.has('left')) x -= 1;
    if (k.has('right')) x += 1;
    x += this.vmove.x;
    y += this.vmove.y;
    const l = Math.hypot(x, y);
    if (l > 1) {
      x /= l;
      y /= l;
    }
    this.move.x = x;
    this.move.y = y;
    if (this.wheelDelta !== 0) {
      this.vpressed.add(this.wheelDelta > 0 ? 'nextWeapon' : 'prevWeapon');
      this.wheelDelta = 0;
    }
    this.pressedSet.clear();
    this.releasedSet.clear();
    this.vpressed.clear();
    this.lookDX = 0;
    this.lookDY = 0;
  }
}

function w_exit() {
  const w = globalThis;
  if (w.document && w.document.exitPointerLock) w.document.exitPointerLock();
}

void MOVE_KEYS;
