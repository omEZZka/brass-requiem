
export class EventBus {
  constructor() {
    this.map = new Map();
  }

  on(name, fn) {
    let list = this.map.get(name);
    if (!list) {
      list = [];
      this.map.set(name, list);
    }
    list.push(fn);
    return () => this.off(name, fn);
  }

  once(name, fn) {
    const off = this.on(name, (p) => {
      off();
      fn(p);
    });
    return off;
  }

  off(name, fn) {
    const list = this.map.get(name);
    if (!list) return;
    const i = list.indexOf(fn);
    if (i >= 0) list.splice(i, 1);
  }

  emit(name, payload) {
    const list = this.map.get(name);
    if (!list) return;
    const copy = list.slice();
    for (let i = 0; i < copy.length; i++) {
      try {
        copy[i](payload);
      } catch (e) {
        console.error(`[bus] ошибка обработчика "${name}":`, e);
      }
    }
  }
}

export const bus = new EventBus();

export const G = {
  bus,

  settings: null,
  save: null,
  input: null,
  physics: null,
  audio: null,
  music: null,
  renderer: null,
  scene: null,
  camera: null,
  postfx: null,
  sky: null,
  lights: null,
  particles: null,
  fx: null,
  mats: null,
  kit: null,
  props: null,
  level: null,
  player: null,
  weapons: null,
  enemies: null,
  projectiles: null,
  npcs: null,
  story: null,
  ui: null,

  time: 0,
  realTime: 0,
  dt: 0,
  frame: 0,
  state: 'boot',
  debug: false,
  dev: typeof __DEV__ !== 'undefined' ? __DEV__ : false,
};

export const EV = {
  GAME_STATE: 'game:state',
  LEVEL_LOADED: 'level:loaded',
  LEVEL_UNLOADED: 'level:unloaded',
  LEVEL_START: 'level:start',

  PLAYER_DAMAGE: 'player:damage',
  PLAYER_HEAL: 'player:heal',
  PLAYER_DEAD: 'player:dead',
  PLAYER_STEP: 'player:step',
  PLAYER_JUMP: 'player:jump',
  PLAYER_LAND: 'player:land',
  PLAYER_SPAWN: 'player:spawn',

  WEAPON_FIRE: 'weapon:fire',
  WEAPON_SWITCH: 'weapon:switch',
  WEAPON_RELOAD: 'weapon:reload',
  WEAPON_EMPTY: 'weapon:empty',
  WEAPON_HIT: 'weapon:hit',

  ENEMY_SPAWN: 'enemy:spawn',
  ENEMY_DAMAGE: 'enemy:damage',
  ENEMY_DEAD: 'enemy:dead',
  ENEMY_ALERT: 'enemy:alert',
  ENEMY_PHASE: 'enemy:phase',

  FX_EXPLOSION: 'fx:explosion',

  UI_TOAST: 'ui:toast',
  UI_OBJECTIVE: 'ui:objective',
  UI_HINT: 'ui:hint',
  UI_BANNER: 'ui:banner',

  STORY_FLAG: 'story:flag',
  STORY_OBJECTIVE: 'story:objective',
  STORY_CHAPTER: 'story:chapter',
  STORY_ITEM: 'story:item',
  STORY_ENDING: 'story:ending',

  DIALOGUE_START: 'dialogue:start',
  DIALOGUE_END: 'dialogue:end',

  SETTINGS_CHANGED: 'settings:changed',
  INTERACT: 'interact',
};
