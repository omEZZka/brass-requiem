import * as THREE from 'three';
import * as geom from '../gfx/geom.js';
import { RNG } from '../core/mathutil.js';
import { PROPS_STRUCT } from './props_struct.js';
import { PROPS_TECH } from './props_tech.js';
import { PROPS_INTERACT } from './props_interact.js';

export const PROPS = { ...PROPS_STRUCT, ...PROPS_TECH, ...PROPS_INTERACT };

export class PropRegistry {
  constructor(mats) {
    this.P = { mats, geom, rng: new RNG(12345), THREE };
    this.missing = new Set();
  }

  has(name) {
    return name in PROPS;
  }

  names() {
    return Object.keys(PROPS);
  }

  create(name, params = {}) {
    const f = PROPS[name];
    if (!f) {
      if (!this.missing.has(name)) {
        this.missing.add(name);
        console.warn(`[props] неизвестный пропс "${name}"`);
      }
      return PROPS.crate(this.P, {});
    }
    return f(this.P, params);
  }
}
