import { G, bus, EV } from '../core/globals.js';
import * as objs from './levelobjects.js';
import * as act from './levelactors.js';

export class Level {
  constructor() {
    this.reset();
  }

  reset() {
    this.def = null;
    this.root = null;
    this.interactables = [];
    this.triggers = [];
    this.doors = new Map();
    this.pickups = [];
    this.npcs = [];
    this.timers = [];
    this.zones = [];
    this.soundZones = [];
    this.encounters = [];
    this.cutscenes = new Map();
    this.groups = {};
    this.markersList = [];
    this.teleports = [];
    this.flagWatchers = [];
    this.pois = {};
    this.emitters = [];
    this.animators = [];
    this.spawnPoint = { x: 0, y: 0, z: 0, yaw: 0 };
    this.bounds = { min: [-50, -5, -50], max: [50, 30, 50] };
    this.prompt = null;
    this.focus = null;
    this.hideCrosshair = false;
    this.nav = null;
    this.cut = null;
    this.keypad = null;
    this.ended = false;
    this.stats = null;
  }

  async load(def, opts = {}) {
    this.reset();
    this.def = def;
    const kit = G.kit;
    kit.begin({ name: def.id });
    this.root = kit.root;
    G.sky.setEnvironment({ preset: 'sunset_amber', ...(def.env || {}) });
    if (G.music) G.music.setMood(def.music || 'explore');
    if (G.audio && def.ambience) G.audio.setAmbience(def.ambience);
    this.L = this.makeBuilder();
    def.build(this.L);
    this.stats = kit.finalize();
    G.scene.add(kit.root);
    this.emitters = kit.emitters;
    this.animators = kit.animators;
    const b = kit.bounds;
    if (b.min[0] < b.max[0]) this.bounds = { min: [b.min[0] - 2, b.min[1] - 2, b.min[2] - 2], max: [b.max[0] + 2, b.max[1] + 2, b.max[2] + 2] };
    G.story.markers = {};
    for (const m of this.markersList) G.story.markers[m.id] = m.pos;
    if (opts.onProgress) opts.onProgress(1, 'Готово');
  }

  unload() {
    if (this.root) {
      G.scene.remove(this.root);
      G.kit.dispose();
    }
    if (G.lights) G.lights.clear();
    if (G.fx) G.fx.clear();
    if (G.particles) G.particles.clear();
    if (G.player) G.player.blockInput = false;
    this.reset();
  }

  makeBuilder() {
    const kit = G.kit;
    const self = this;
    return {
      box: (...a) => kit.box(...a),
      wall: (...a) => kit.wall(...a),
      floor: (...a) => kit.floor(...a),
      mesh: (...a) => kit.mesh(...a),
      room: (...a) => kit.room(...a),
      stairs: (...a) => kit.stairs(...a),
      platform: (...a) => kit.platform(...a),
      arch: (...a) => kit.arch(...a),
      pillar: (...a) => kit.pillar(...a),
      prop: (name, o) => kit.placeProp(name, o),
      light: (d) => kit.addLight(d),
      emitter: (d) => kit.addEmitter(d),
      anim: (fn) => kit.addAnimator(fn),
      spawn: (o) => {
        self.spawnPoint = { x: o.x, y: o.y, z: o.z, yaw: o.yaw || 0 };
      },
      marker: (id, p) => self.markersList.push({ id, pos: { x: p.x, y: p.y, z: p.z } }),
      poi: (name, p) => {
        self.pois[name] = p;
      },
      zone: (name, o) => self.addZone(name, o),
      soundZone: (o) => self.soundZones.push({ ...o, active: false }),
      door: (o) => self.addDoor(o),
      lever: (o) => self.addLever(o),
      valve: (o) => self.addLever({ ...o, valve: true }),
      keypad: (o) => self.addKeypad(o),
      terminal: (o) => self.addTerminal(o),
      pickup: (item, o) => self.addPickup(item, o),
      item: (item, o) => self.addItem(item, o),
      note: (id, o) => self.addNote(id, o),
      chest: (o) => self.addChest(o),
      workbench: (o) => self.addWorkbench(o),
      lift: (o) => self.addLift(o),
      npc: (o) => self.addNPC(o),
      enemy: (type, o) => self.spawnEnemy(type, o),
      trigger: (o) => self.triggers.push({ ...o, once: o.once !== false, fired: false, inside: false }),
      encounter: (o) => self.addEncounter(o),
      cutscene: (o) => self.cutscenes.set(o.id, o),
      playCutscene: (id) => self.startCutscene(id),
      setFlag: (f, v = true) => G.story.setFlag(f, v),
      flag: (f) => G.story.flag(f),
      give: (it, n) => G.story.give(it, n),
      take: (it, n) => G.story.take(it, n),
      has: (it) => G.story.has(it),
      dialogue: (id) => G.story.startDialogue(id),
      toast: (t) => bus.emit(EV.UI_TOAST, { text: t }),
      objective: (id) => G.story.completeObjective(id),
      endLevel: () => {
        const f = G.story.chapter && G.story.chapter.final;
        if (f && !self.ended) {
          self.ended = true;
          G.story.setFlag(f, true);
        }
      },
      checkpoint: () => G.game && G.game.checkpoint(),
      spawnEnemy: (type, o) => self.spawnEnemy(type, o),
      openDoor: (id) => self.setDoor(id, true),
      closeDoor: (id) => self.setDoor(id, false),
      lockDoor: (id) => self.lockDoor(id, true),
      unlockDoor: (id) => self.lockDoor(id, false),
      after: (s, fn) => self.timers.push({ t: s, fn }),
      fade: (to, s) => (G.ui && G.ui.fade ? G.ui.fade(to, s) : Promise.resolve()),
      sound: (name, pos) => G.audio && G.audio.play(name, pos ? { pos } : {}),
      title: (t) => G.ui && G.ui.zoneTitle && G.ui.zoneTitle(t),
      hint: (t) => bus.emit(EV.UI_HINT, { text: t }),
      banner: (t, s) => bus.emit(EV.UI_BANNER, { text: t, sub: s }),
      face: (x, z) => {
        const p = G.player.pos;
        G.player.yaw = Math.atan2(-(x - p.x), -(z - p.z));
      },
      wake: (group) => G.enemies.alertGroup(group, G.player.pos),
      music: (m) => G.music && G.music.setMood(m),
      use: (o) => self.addUse(o),
      onFlag: (f, fn) => self.flagWatchers.push({ f, fn, done: false }),
    };
  }

  update(dt) {
    if (this.ended) return;
    const t = G.time;
    for (const a of this.animators) a(t, dt);
    for (let i = this.timers.length - 1; i >= 0; i--) {
      const tm = this.timers[i];
      tm.t -= dt;
      if (tm.t <= 0) {
        this.timers.splice(i, 1);
        tm.fn();
      }
    }
    for (const w of this.flagWatchers) {
      if (!w.done && G.story.flag(w.f)) {
        w.done = true;
        w.fn(this.L);
      }
    }
    this.updateTriggers();
    this.updateZones();
    this.updateDoors(dt);
    this.updatePickups(dt);
    this.updateEmitters(dt);
    this.updateNPCs(dt);
    if (this.cut) this.updateCutscene(dt);
    else this.findFocus();
  }
}

Object.assign(Level.prototype, objs, act);
