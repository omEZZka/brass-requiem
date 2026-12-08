import * as THREE from 'three';
import { G, bus, EV } from './globals.js';
import { Settings } from './settings.js';
import { SaveSystem } from './save.js';
import { clamp01, damp } from './mathutil.js';
import { MaterialLibrary } from '../gfx/materials.js';
import { PostFX } from '../gfx/postfx.js';
import { Sky } from '../gfx/sky.js';
import { LightPool } from '../gfx/lights.js';
import { Particles } from '../gfx/particles.js';
import { Effects } from '../gfx/effects.js';
import { LevelKit } from '../world/levelkit.js';
import { PropRegistry } from '../world/props.js';
import { Physics } from './physics.js';
import { Input } from './input.js';
import { Player } from '../game/player.js';
import { AudioSys } from '../audio/audio.js';
import { Music } from '../audio/music.js';
import { UI } from '../ui/ui.js';
import { Weapons } from '../game/weapons.js';
import { Projectiles } from '../game/projectiles.js';
import { Enemies } from '../game/enemies.js';
import { NavGrid } from './navgrid.js';
import { Level } from '../world/level.js';
import { Story } from '../game/story.js';
import { createNPC, NPC_LOOKS } from '../game/npc.js';
import { STORY } from '../content/story/index.js';
import { LEVELS } from '../content/levels/index.js';
import '../ui/style.css';

const nextFrame = () => new Promise((r) => setTimeout(r, 0));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const _v = new THREE.Vector3();
const _fwd = new THREE.Vector3();

function nullRenderer(canvas) {
  const size = new THREE.Vector2(1280, 720);
  const info = { render: { calls: 0, triangles: 0 }, programs: [], memory: { geometries: 0, textures: 0 }, autoReset: false, reset() {} };
  return {
    domElement: canvas, info, shadowMap: { enabled: false }, toneMapping: 0, toneMappingExposure: 1, outputColorSpace: '',
    setPixelRatio() {}, getPixelRatio: () => 1, setSize(w, h) { size.set(w, h); }, getSize: (t) => (t ? t.copy(size) : size),
    render() {}, dispose() {}, extensions: { has: () => false, get: () => null }, capabilities: { isWebGL2: true, maxTextureSize: 4096, getMaxAnisotropy: () => 1 },
    getContext: () => null, setRenderTarget() {}, getRenderTarget: () => null, clear() {}, compile() {}, setClearColor() {}, getClearAlpha: () => 1,
    getActiveCubeFace: () => 0, getActiveMipmapLevel: () => 0, readRenderTargetPixels() {}, getDrawingBufferSize: (t) => (t ? t.copy(size) : size.clone()),
    getViewport: (t) => (t ? t.set(0, 0, size.x, size.y) : new THREE.Vector4(0, 0, size.x, size.y)), setViewport() {},
    getScissor: (t) => (t ? t.set(0, 0, size.x, size.y) : new THREE.Vector4()), setScissor() {}, setScissorTest() {},
    initTexture() {}, initRenderTarget() {}, resetState() {}, forceContextLoss() {}, copyFramebufferToTexture() {}, getContextAttributes: () => ({}),
    compileAsync: () => Promise.resolve(), properties: { get: () => ({}) }, state: { reset() {}, buffers: { depth: { setTest() {}, setMask() {} }, color: { setClear() {} }, stencil: { setTest() {} } } },
    xr: { isPresenting: false }, autoClear: true, sortObjects: true, localClippingEnabled: false, clearDepth() {}, clearColor() {}, clearStencil() {},
    setOpaqueSort() {}, setTransparentSort() {}, setAnimationLoop() {}, renderAsync: () => Promise.resolve(), getClearColor: (t) => (t || new THREE.Color()),
  };
}

export class Game {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.headless = !!opts.headless;
    G.game = this;
    this.params = new URLSearchParams(globalThis.location ? globalThis.location.search : '');
    G.debug = this.params.has('debug');
    G.god = this.params.has('god');
    G.settings = new Settings();
    const touch = ('ontouchstart' in globalThis) || (globalThis.navigator && globalThis.navigator.maxTouchPoints > 0);
    if (G.settings.fresh && touch && !this.params.has('quality')) G.settings.applyQuality('medium');
    G.save = new SaveSystem();
    G.renderer = this.headless
      ? nullRenderer(canvas)
      : new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance' });
    G.renderer.outputColorSpace = THREE.SRGBColorSpace;
    G.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    G.renderer.toneMappingExposure = 1.0;
    G.renderer.info.autoReset = false;
    G.scene = new THREE.Scene();
    G.camera = new THREE.PerspectiveCamera(G.settings.get('fov'), 16 / 9, 0.07, 900);
    G.camera.rotation.order = 'YXZ';
    G.scene.add(G.camera);
    this.shakeAmt = 0;
    this.shakeTime = 0;
    this.shakeDur = 0.001;
    this.damageFlash = 0;
    this.hudTimer = 0;
    this.fps = 60;
    this.frameMs = 16;
    this.menuAngle = 0;
    this.busy = false;
    this.last = 0;
    this.loop = this.loop.bind(this);
  }

  async boot() {
    const ui = (G.ui = new UI(document.getElementById('ui')));
    ui.setState('loading');
    ui.loading(0.02, 'Механизмы заводятся…');
    await nextFrame();

    G.mats = new MaterialLibrary({ texSize: G.settings.get('texSize') });
    await G.mats.init((f, label) => ui.loading(0.05 + f * 0.6, label || 'Материалы'));

    ui.loading(0.68, 'Свет и небо');
    G.postfx = new PostFX(G.renderer, G.scene, G.camera);
    G.sky = new Sky(G.renderer, G.scene);
    G.lights = new LightPool(G.scene, G.settings.get('lights'));
    G.particles = new Particles(G.scene, 3000);
    G.fx = new Effects(G.scene, G.particles, G.lights);

    ui.loading(0.74, 'Звук');
    G.audio = new AudioSys();
    G.music = new Music(G.audio);

    ui.loading(0.78, 'Мир');
    G.physics = new Physics();
    G.props = new PropRegistry(G.mats);
    G.kit = new LevelKit({
      mats: G.mats,
      physics: G.physics,
      particles: G.particles,
      lights: G.lights,
      audio: G.audio,
      props: G.props,
    });
    G.input = new Input(G.renderer.domElement);
    G.player = new Player();

    ui.loading(0.84, 'Оружие');
    G.weapons = new Weapons();
    await G.weapons.init();
    G.projectiles = new Projectiles();
    G.enemies = new Enemies();
    G.npcs = { create: createNPC, looks: NPC_LOOKS };
    G.story = new Story(STORY);
    G.level = new Level();

    this.bind();
    this.applySettings();
    this.resize();
    globalThis.addEventListener('resize', () => this.resize());
    globalThis.__onBack = () => this.onBack();
    globalThis.__onPause = () => {
      if (G.state === 'playing') this.pause();
    };
    globalThis.__onResume = () => {};
    this.exposeDebug();
    this.installErrorOverlay();

    ui.loading(1, 'Готово');
    const auto = this.params.get('level');
    if (auto && LEVELS[auto]) {
      if (this.params.has('mute')) G.audio.setVolumes({ master: 0, sfx: 0, music: 0 });
      await this.startLevel(auto);
      this.applyUrlParams();
    } else {
      this.toMenu();
    }
    this.last = performance.now();
    if (!this.headless) requestAnimationFrame(this.loop);
  }

  bind() {
    const ui = G.ui;
    ui.on('start', () => this.newGame());
    ui.on('continue', () => this.continueGame());
    ui.on('resume', () => this.resume());
    ui.on('restart', () => this.restartCheckpoint());
    ui.on('toMenu', () => this.toMenu());
    ui.on('quit', () => this.quit());
    ui.on('journal:closed', () => this.resume());
    ui.on('ending:done', () => this.toMenu());
    ui.on('dialogue:next', () => G.story.dialogueNext());
    ui.on('dialogue:choose', (i) => G.story.dialogueChoose(i));
    ui.on('note:closed', () => G.story.noteClosed());
    ui.on('keypad', (v) => G.level.keypadResult(v));
    ui.on('upgrade:buy', (id) => G.story.buyUpgrade(id));
    bus.on(EV.SETTINGS_CHANGED, () => this.applySettings());
    bus.on(EV.PLAYER_DEAD, () => this.onDead());
    bus.on(EV.PLAYER_DAMAGE, (e) => this.onPlayerDamage(e));
    bus.on('fx:shake', (e) => this.addShake(e.amount, e.duration));
    bus.on('story:chapterDone', () => this.nextChapter());
    bus.on('story:ending', (e) => this.onEnding(e));
  }

  setState(state) {
    const prev = G.state;
    if (prev === state) return;
    G.state = state;
    bus.emit(EV.GAME_STATE, { state, prev });
    if (G.ui) G.ui.setState(state);
  }

  applySettings() {
    const s = G.settings;
    if (G.lights) G.lights.setCount(s.get('lights'));
    if (G.postfx) {
      G.postfx.setQuality({
        bloom: s.get('bloom'),
        bloomStrength: s.get('bloomStrength'),
        bloomRadius: 0.6,
        bloomThreshold: 0.82,
        grain: 0.035,
        vignette: 0.42,
        chroma: 0.0012,
        aa: s.get('quality') === 'ultra',
      });
    }
    if (G.particles) G.particles.setDensity(s.get('particles'));
    if (G.camera) {
      G.camera.fov = s.get('fov');
      G.camera.updateProjectionMatrix();
    }
    if (G.audio) G.audio.setVolumes({ master: s.get('master'), sfx: s.get('sfx'), music: s.get('music') });
    if (G.input) {
      G.input.setSensitivity(s.get('sensitivity'));
      G.input.setInvertY(s.get('invertY'));
    }
    if (G.ui) {
      const t = s.get('touch');
      G.ui.setTouch(t === 'on' || (t === 'auto' && (('ontouchstart' in globalThis) || (globalThis.navigator && globalThis.navigator.maxTouchPoints > 0))));
    }
    this.resize();
  }

  resize() {
    if (!G.renderer) return;
    const w = Math.max(1, globalThis.innerWidth || 1280);
    const h = Math.max(1, globalThis.innerHeight || 720);
    const dpr = Math.min(globalThis.devicePixelRatio || 1, 2);
    const scale = G.settings ? G.settings.get('renderScale') : 1;
    G.renderer.setPixelRatio(dpr * scale);
    G.renderer.setSize(w, h, false);
    if (G.postfx) G.postfx.setSize(w, h);
    if (G.camera) {
      G.camera.aspect = w / h;
      G.camera.updateProjectionMatrix();
    }
    this.viewW = w;
    this.viewH = h;
  }

  async newGame() {
    if (this.busy) return;
    await G.audio.unlock();
    G.save.clear();
    G.story.reset();
    G.weapons.reset();
    G.player.maxHealth = 100;
    G.player.health = 100;
    await this.startChapter('prologue');
  }

  async continueGame() {
    if (this.busy) return;
    await G.audio.unlock();
    const d = G.save.read();
    if (!d) {
      await this.newGame();
      return;
    }
    this.restore(d);
    const ch = G.story.chapter;
    if (!ch) {
      await this.newGame();
      return;
    }
    await this.startLevel(ch.level, { spawn: d.spawn });
  }

  async startChapter(id) {
    const ch = G.story.setChapter(id);
    if (!ch) return;
    this.setState('loading');
    if (G.ui.titleCard) await G.ui.titleCard(ch.title, ch.subtitle, ch.intro);
    await this.startLevel(ch.level);
  }

  async startLevel(levelId, opts = {}) {
    const def = LEVELS[levelId];
    if (!def) {
      console.error(`[engine] уровень "${levelId}" не найден`);
      return;
    }
    this.busy = true;
    this.setState('loading');
    G.ui.loading(0, 'Загрузка уровня');
    await nextFrame();
    try {
      G.level.unload();
      G.enemies.clear();
      G.projectiles.clear();
      G.physics.clear();
      await G.level.load(def, {
        onProgress: (f, t) => G.ui.loading(f, t || 'Сборка уровня'),
      });
      if (!this.headless) G.sky.bakeEnvironment();
      const nav = new NavGrid(G.physics, G.level.bounds, 0.75);
      const dcols = [...G.level.doors.values()].map((d) => [d.col, d.col.enabled]);
      for (const [c] of dcols) c.enabled = false;
      nav.build();
      for (const [c, en] of dcols) c.enabled = en;
      G.enemies.setNav(nav);
      G.level.nav = nav;
      const sp = opts.spawn || G.level.spawnPoint;
      G.player.spawn(new THREE.Vector3(sp.x, sp.y, sp.z), sp.yaw || 0);
      G.time = 0;
      this.levelStart = this.snapshot();
      G.save.clearCheckpoint();
      this.setState('playing');
      G.ui.hud.setVisible(true);
      G.ui.loading(1, 'Готово');
      bus.emit(EV.LEVEL_LOADED, { level: G.level });
      bus.emit(EV.LEVEL_START, {});
      if (G.ui.fade) {
        G.ui.fade(1, 0);
        G.ui.fade(0, 1.2);
      }
      if (globalThis.__game) globalThis.__game.ready = true;
    } catch (e) {
      console.error('[engine] ошибка загрузки уровня:', e);
      this.showError(e);
    } finally {
      this.busy = false;
    }
  }

  snapshot() {
    const p = G.player;
    return {
      chapter: G.story.chapterId,
      story: G.story.toJSON(),
      weapons: G.weapons.toJSON(),
      player: { health: p.health, maxHealth: p.maxHealth },
      level: G.level.def ? G.level.def.id : null,
      spawn: { x: p.pos.x, y: p.pos.y, z: p.pos.z, yaw: p.yaw },
    };
  }

  restore(d) {
    G.story.fromJSON(d.story || {});
    G.weapons.fromJSON(d.weapons || {});
    if (d.player) {
      G.player.maxHealth = d.player.maxHealth || 100;
      G.player.health = d.player.health || G.player.maxHealth;
    }
  }

  saveGame() {
    const d = this.snapshot();
    if (!d.level) return;
    G.save.write(d);
    G.save.writeCheckpoint(d);
  }

  checkpoint() {
    const d = this.snapshot();
    if (d.level) G.save.writeCheckpoint(d);
  }

  pause() {
    if (G.state !== 'playing') return;
    this.setState('paused');
    G.ui.showPause();
  }

  resume() {
    if (G.state !== 'paused' && G.state !== 'journal') return;
    if (G.ui.hidePause) G.ui.hidePause();
    if (G.ui.hideJournal) G.ui.hideJournal();
    this.setState('playing');
  }

  openJournal(tab = 'objectives') {
    if (G.state !== 'playing' && G.state !== 'paused') return;
    this.setState('paused');
    if (G.ui.hidePause) G.ui.hidePause();
    G.ui.showJournal(tab);
  }

  toMenu() {
    if (G.level) G.level.unload();
    if (G.enemies) G.enemies.clear();
    if (G.projectiles) G.projectiles.clear();
    if (G.physics) G.physics.clear();
    this.setState('menu');
    if (G.ui.hud) G.ui.hud.setVisible(false);
    if (G.ui.hideDeath) G.ui.hideDeath();
    if (G.ui.hidePause) G.ui.hidePause();
    if (G.ui.showMenu) G.ui.showMenu();
    if (G.sky) {
      G.sky.setEnvironment({ preset: 'sunset_amber', fogDensity: 0.006, skyline: true, clouds: 0.7 });
      if (!this.headless) G.sky.bakeEnvironment();
    }
    if (G.music) G.music.setMood('menu');
    if (globalThis.__game) globalThis.__game.ready = true;
  }

  async restartCheckpoint() {
    if (this.busy) return;
    if (G.ui.hideDeath) G.ui.hideDeath();
    const cp = G.save.readCheckpoint() || this.levelStart;
    if (!cp) {
      this.toMenu();
      return;
    }
    this.restore(cp);
    const lv = cp.level || (G.story.chapter && G.story.chapter.level);
    await this.startLevel(lv, { spawn: cp.spawn });
  }

  async nextChapter() {
    if (this.busy) return;
    this.busy = true;
    try {
      this.saveGame();
      const next = G.story.nextChapter();
      if (!next) {
        this.busy = false;
        return;
      }
      this.setState('loading');
      if (G.ui.fade) await G.ui.fade(1, 0.8);
      await this.startChapter(next.id);
    } finally {
      this.busy = false;
    }
  }

  onEnding(e) {
    this.setState('ending');
    const ending = G.story.data.ENDINGS[e.id];
    if (ending && G.ui.showEnding) G.ui.showEnding(ending, e.id);
    if (G.music) G.music.setMood('triumph');
  }

  onDead() {
    this.setState('dead');
    if (G.ui.showDeath) G.ui.showDeath();
    if (G.music) G.music.stinger('death');
  }

  onPlayerDamage(e) {
    this.damageFlash = Math.min(1, this.damageFlash + (e.amount || 10) / 30);
    this.addShake(Math.min(0.5, (e.amount || 10) / 60), 0.25);
    if (G.ui.hud.damageFrom && e.source) {
      const p = G.player;
      const dx = e.source.x - p.pos.x;
      const dz = e.source.z - p.pos.z;
      G.ui.hud.damageFrom(Math.atan2(dx, -dz) + p.yaw);
    }
    if (globalThis.Android && globalThis.Android.vibrate) globalThis.Android.vibrate(40);
  }

  addShake(amount, duration = 0.3) {
    if (amount >= this.shakeAmt || this.shakeTime >= this.shakeDur) {
      this.shakeAmt = Math.max(amount, this.shakeAmt * 0.5);
      this.shakeDur = duration;
      this.shakeTime = 0;
    }
  }

  quit() {
    if (globalThis.Android && globalThis.Android.exit) globalThis.Android.exit();
  }

  onBack() {
    switch (G.state) {
      case 'playing':
        this.pause();
        return '1';
      case 'paused':
        this.resume();
        return '1';
      case 'menu':
        return '0';
      default:
        return '1';
    }
  }

  showError(e) {
    const el = document.getElementById('ui');
    if (!el) return;
    const pre = document.createElement('pre');
    pre.style.cssText = 'position:fixed;left:8px;bottom:8px;right:8px;z-index:9999;color:#ffb4a0;background:rgba(40,0,0,.85);padding:8px;font:12px monospace;white-space:pre-wrap;pointer-events:none';
    pre.textContent = `Ошибка: ${(e && e.stack) || e}`;
    el.appendChild(pre);
  }

  installErrorOverlay() {
    globalThis.addEventListener('error', (ev) => {
      console.error('[runtime]', ev.message, ev.filename, ev.lineno);
      if (G.debug) this.showError(ev.error || ev.message);
    });
    globalThis.addEventListener('unhandledrejection', (ev) => {
      console.error('[promise]', ev.reason);
      if (G.debug) this.showError(ev.reason);
    });
  }

  applyUrlParams() {
    const p = this.params;
    const pl = G.player;
    if (p.has('god')) {
      G.god = true;
      pl.maxHealth = 9999;
      pl.health = 9999;
    }
    const tp = p.get('tp');
    if (tp) {
      const a = tp.split(',').map(Number);
      pl.pos.set(a[0], a[1], a[2]);
      pl.vel.set(0, 0, 0);
      if (a.length > 3) pl.yaw = a[3];
      if (a.length > 4) pl.pitch = a[4];
    }
    const poi = p.get('poi');
    if (poi && G.level.pois && G.level.pois[poi]) {
      const q = G.level.pois[poi];
      pl.pos.set(q.x, q.y, q.z);
      pl.vel.set(0, 0, 0);
      pl.yaw = q.yaw || 0;
      pl.pitch = q.pitch || 0;
    }
    const fl = p.get('flag');
    if (fl) for (const f of fl.split(',')) G.story.setFlag(f, true);
    const give = p.get('give');
    if (give) for (const it of give.split(',')) G.story.give(it, 1);
    if (p.has('nohud') && G.ui.hud) G.ui.hud.setVisible(false);
    if (p.has('free')) G.freeCam = true;
  }

  exposeDebug() {
    const self = this;
    globalThis.__game = {
      ready: false,
      G,
      perf: () => ({
        fps: Math.round(self.fps),
        frameMs: +self.frameMs.toFixed(2),
        calls: G.renderer.info.render.calls,
        tris: G.renderer.info.render.triangles,
        programs: G.renderer.info.programs ? G.renderer.info.programs.length : 0,
        geometries: G.renderer.info.memory.geometries,
        textures: G.renderer.info.memory.textures,
        state: G.state,
        level: G.level.def ? G.level.def.id : null,
        enemies: G.enemies.list ? G.enemies.list.length : 0,
        time: +G.time.toFixed(1),
        pos: [+G.player.pos.x.toFixed(2), +G.player.pos.y.toFixed(2), +G.player.pos.z.toFixed(2)],
      }),
      tp: (x, y, z, yaw = 0, pitch = 0) => {
        G.player.pos.set(x, y, z);
        G.player.vel.set(0, 0, 0);
        G.player.yaw = yaw;
        G.player.pitch = pitch;
      },
      poi: (name) => {
        const q = G.level.pois && G.level.pois[name];
        if (!q) return false;
        G.player.pos.set(q.x, q.y, q.z);
        G.player.vel.set(0, 0, 0);
        G.player.yaw = q.yaw || 0;
        G.player.pitch = q.pitch || 0;
        return true;
      },
      pois: () => Object.keys(G.level.pois || {}),
      give: (item, n = 1) => G.story.give(item, n),
      flag: (f, v = true) => G.story.setFlag(f, v),
      start: (id) => self.startLevel(id),
      chapter: (id) => self.startChapter(id),
      kill: () => G.enemies.killAll(),
      shake: (a, d) => self.addShake(a, d),
    };
  }

  loop(now) {
    requestAnimationFrame(this.loop);
    const raw = (now - this.last) / 1000;
    this.last = now;
    const dt = Math.min(0.05, Math.max(0, raw));
    this.frame(dt);
  }

  frame(dt) {
    G.realTime += dt;
    G.frame++;
    this.frameMs = damp(this.frameMs, dt * 1000, 4, dt);
    this.fps = 1000 / Math.max(1, this.frameMs);
    const st = G.state;
    const playing = st === 'playing';
    const simDt = playing ? dt : 0;
    G.dt = simDt;
    G.renderer.info.reset();

    if (playing) {
      G.time += dt;
      if (G.input.pressed('pause')) {
        this.pause();
      } else if (G.input.pressed('journal')) {
        this.openJournal();
      } else {
        G.player.update(dt);
        G.weapons.update(dt);
        G.enemies.update(dt);
        G.projectiles.update(dt);
        G.level.update(dt);
      }
    } else if (st === 'paused') {
      if (G.input.pressed('pause')) this.resume();
    }

    const visDt = st === 'paused' || st === 'dead' || st === 'loading' ? 0 : dt;
    if (visDt > 0) {
      G.particles.update(visDt, G.camera);
      G.fx.update(visDt);
      G.lights.update(visDt, G.camera.position);
      G.sky.update(visDt, G.camera);
      G.audio.update(visDt);
      G.music.update(visDt);
    }
    if (st === 'menu') this.updateMenuCamera(dt);
    if (playing || st === 'cutscene') this.applyShake(dt);

    if (G.postfx) {
      this.damageFlash = Math.max(0, this.damageFlash - dt * 2.2);
      G.postfx.setDamage(this.damageFlash);
      const hp = G.player.health / Math.max(1, G.player.maxHealth);
      G.postfx.setLowHealth(playing ? clamp01(1 - hp / 0.35) : 0);
      G.postfx.render(visDt);
    }

    this.hudTimer += dt;
    if (this.hudTimer >= 0.05) {
      this.hudTimer = 0;
      this.updateHud();
    }
    if (G.input) G.input.update();
  }

  updateMenuCamera(dt) {
    this.menuAngle += dt * 0.03;
    const a = this.menuAngle;
    G.camera.position.set(Math.sin(a) * 70, 34, Math.cos(a) * 70);
    G.camera.lookAt(Math.sin(a + 0.6) * 40, 26, Math.cos(a + 0.6) * 40);
  }

  applyShake(dt) {
    if (this.shakeTime >= this.shakeDur) {
      this.shakeAmt = 0;
      return;
    }
    this.shakeTime += dt;
    const k = this.shakeAmt * (1 - this.shakeTime / this.shakeDur);
    const t = G.realTime * 43;
    G.camera.position.x += Math.sin(t * 1.3) * k * 0.12;
    G.camera.position.y += Math.sin(t * 1.7 + 1) * k * 0.12;
    G.camera.rotation.z += Math.sin(t * 2.1 + 2) * k * 0.03;
  }

  updateHud() {
    const hud = G.ui.hud;
    if (!hud) return;
    const st = G.state;
    if (st !== 'playing' && st !== 'dialogue' && st !== 'cutscene') return;
    const p = G.player;
    hud.setHealth(p.health, p.maxHealth);
    hud.setStamina(p.stamina);
    hud.setLantern(p.lanternOn);
    if (G.weapons.hudInfo) {
      const info = G.weapons.hudInfo();
      if (info) hud.setAmmo(info);
    }
    if (G.weapons.slots) hud.setWeapons(G.weapons.slots());
    hud.setObjective(G.story.currentObjectiveText());
    hud.setPrompt(G.level.prompt || null);
    const spread = G.weapons.spread || 0;
    hud.setCrosshair({ visible: st === 'playing' && !G.level.hideCrosshair, spread, hit: false });

    const m = G.story.currentMarker();
    if (m && st === 'playing') {
      _v.set(m.x, m.y, m.z);
      const dist = _v.distanceTo(G.camera.position);
      _v.project(G.camera);
      const behind = _v.z > 1;
      let sx = (_v.x * 0.5 + 0.5) * this.viewW;
      let sy = (-_v.y * 0.5 + 0.5) * this.viewH;
      if (behind) {
        sx = this.viewW - sx;
        sy = this.viewH - 40;
      }
      sx = Math.min(this.viewW - 40, Math.max(40, sx));
      sy = Math.min(this.viewH - 40, Math.max(40, sy));
      hud.setMarker(sx, sy, dist, true);
      const bearing = Math.atan2(m.x - p.pos.x, -(m.z - p.pos.z));
      hud.setCompass(-p.yaw, [{ angle: bearing, kind: 'objective' }]);
    } else {
      hud.setMarker(0, 0, 0, false);
      hud.setCompass(-p.yaw, []);
    }
    void _fwd;
  }
}
