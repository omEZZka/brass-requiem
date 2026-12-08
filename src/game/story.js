import { G, bus, EV } from '../core/globals.js';

const AMMO = { ammo_rivets: 'rivets', ammo_shells: 'shells', ammo_coils: 'coils', ammo_cells: 'cells', ammo_grenades: 'grenades' };
const OPTIONAL = new Set(['ch1_freed', 'ch2_sabotage']);
const SOUND = { weapon: 'pickup_item', ammo: 'pickup_ammo', currency: 'pickup_cog', key: 'pickup_key', consumable: 'pickup_health', quest: 'pickup_item' };

export class Story {
  constructor(data) {
    this.data = data || {};
    this.chapters = this.data.CHAPTERS || [];
    this.markers = {};
    this.reset();
  }

  reset() {
    this.flags = {};
    this.inv = {};
    this.notes = [];
    this.codex = [];
    this.upgrades = {};
    this.chapterId = null;
    this.chapter = null;
    this.dialogue = null;
    this.reading = false;
  }

  setGameState(s) {
    if (G.game && G.game.setState) G.game.setState(s);
    else {
      G.state = s;
      if (G.ui && G.ui.setState) G.ui.setState(s);
    }
  }

  setChapter(id) {
    const ch = this.chapters.find((c) => c.id === id);
    if (!ch) {
      console.warn(`[story] глава "${id}" не найдена`);
      return null;
    }
    this.chapterId = id;
    this.chapter = ch;
    bus.emit(EV.STORY_CHAPTER, { id });
    return ch;
  }

  nextChapter() {
    const i = this.chapters.findIndex((c) => c.id === this.chapterId);
    const n = i >= 0 ? this.chapters[i + 1] : null;
    if (!n) return null;
    this.setChapter(n.id);
    return n;
  }

  flag(n) {
    return !!this.flags[n];
  }

  setFlag(n, v = true) {
    if (this.flags[n] === v) return;
    this.flags[n] = v;
    if (!v) return;
    const unl = this.data.CODEX_UNLOCK && this.data.CODEX_UNLOCK[n];
    if (unl) for (const c of unl) this.unlockCodex(c);
    for (const q of Array.isArray(this.data.QUESTS) ? this.data.QUESTS : []) {
      if (q.finalFlag === n && !this.flags['rw_' + q.id]) {
        this.flags['rw_' + q.id] = true;
        for (const [it, k] of q.reward || []) this.give(it, k ?? 1);
      }
    }
    bus.emit(EV.STORY_FLAG, { flag: n, value: v });
    this.refresh();
  }

  refresh() {
    if (!this.chapter) return;
    for (const o of this.chapter.objectives || []) {
      if (!this.flags[o.flag] && this.available(o)) bus.emit(EV.STORY_OBJECTIVE, { id: o.id, text: o.text });
    }
    if (this.chapter.final && this.flags[this.chapter.final]) bus.emit('story:chapterDone', {});
  }

  available(o) {
    return (o.requires || []).every((r) => this.flags[r]);
  }

  objectives() {
    if (!this.chapter) return [];
    return (this.chapter.objectives || []).map((o) => ({
      id: o.id,
      text: o.text,
      done: !!this.flags[o.flag],
      optional: OPTIONAL.has(o.id) || !!o.optional,
      active: !this.flags[o.flag] && this.available(o),
    }));
  }

  currentObjective() {
    const list = this.objectives().filter((o) => o.active);
    return list.find((o) => !o.optional) || list[0] || null;
  }

  currentObjectiveText() {
    const o = this.currentObjective();
    return o ? o.text : '';
  }

  currentMarker() {
    const o = this.currentObjective();
    return o ? this.markers[o.id] || null : null;
  }

  completeObjective(id) {
    const o = this.chapter && (this.chapter.objectives || []).find((x) => x.id === id);
    if (o) this.setFlag(o.flag);
  }

  has(item) {
    if (AMMO[item]) return G.weapons && G.weapons.hasAmmo ? G.weapons.hasAmmo(AMMO[item]) : true;
    if (item.startsWith('wpn_')) return G.weapons ? G.weapons.has(item) : !!this.inv[item];
    return this.inv[item] || 0;
  }

  give(item, n = 1) {
    const it = this.data.ITEMS ? this.data.ITEMS[item] : null;
    if (AMMO[item]) {
      if (G.weapons) G.weapons.addAmmo(AMMO[item], n);
    } else {
      this.inv[item] = (this.inv[item] || 0) + n;
      if (item.startsWith('wpn_') && G.weapons) G.weapons.give(item);
    }
    bus.emit(EV.STORY_ITEM, { item, n });
    if (it) bus.emit(EV.UI_TOAST, { text: `Получено: ${it.name}${n > 1 ? ' ×' + n : ''}`, icon: it.icon });
    if (G.audio) G.audio.play(item.startsWith('gear_seraph') ? 'pickup_gear' : SOUND[it ? it.type : 'quest'] || 'pickup_item');
    if (item === 'cogs' && G.ui && G.ui.hud && G.ui.hud.setCogs) G.ui.hud.setCogs(this.inv.cogs || 0);
  }

  take(item, n = 1) {
    if (AMMO[item]) {
      if (G.weapons) G.weapons.addAmmo(AMMO[item], -n);
      return;
    }
    this.inv[item] = (this.inv[item] || 0) - n;
    if (this.inv[item] <= 0) delete this.inv[item];
    if (item === 'cogs' && G.ui && G.ui.hud && G.ui.hud.setCogs) G.ui.hud.setCogs(this.inv.cogs || 0);
  }

  cogs() {
    return this.inv.cogs || 0;
  }

  startDialogue(id, npcId = null) {
    const def = this.data.DIALOGUES ? this.data.DIALOGUES[id] : null;
    if (!def) {
      console.warn(`[story] диалог "${id}" не найден`);
      return Promise.resolve();
    }
    if (this.dialogue || this.reading) return Promise.resolve();
    this.setGameState('dialogue');
    bus.emit(EV.DIALOGUE_START, { id, npc: npcId });
    return new Promise((resolve) => {
      this.dialogue = { id, def, node: null, line: 0, resolve, npcId, choiceMap: [] };
      this._enter('start');
    });
  }

  _ok(c) {
    if (c.require && !this.flag(c.require)) return false;
    if (c.requireNot && this.flag(c.requireNot)) return false;
    if (c.requireItem && !this.has(c.requireItem)) return false;
    return true;
  }

  _apply(n) {
    for (const f of n.set || []) this.setFlag(f, true);
    for (const [it, k] of n.give || []) this.give(it, k ?? 1);
    for (const [it, k] of n.take || []) this.take(it, k ?? 1);
  }

  _lines(n) {
    return Array.isArray(n.text) ? n.text : [n.text || ''];
  }

  _enter(id) {
    const d = this.dialogue;
    if (!d || id === 'end' || !d.def.nodes[id]) {
      this._end();
      return;
    }
    let node = d.def.nodes[id];
    if (node.variants) {
      for (const v of node.variants) {
        if (this._ok(v)) {
          node = { ...node, ...v };
          break;
        }
      }
    }
    d.node = node;
    d.line = 0;
    this._apply(node);
    if (!this.dialogue) return;
    this._show();
  }

  _show() {
    const d = this.dialogue;
    if (!d || !G.ui || !G.ui.dialogue) return;
    const n = d.node;
    const lines = this._lines(n);
    const last = d.line >= lines.length - 1;
    let choices = null;
    d.choiceMap = [];
    if (last && n.choices && n.choices.length) {
      choices = [];
      n.choices.forEach((c, i) => {
        if (c.require && !this.flag(c.require)) return;
        if (c.requireNot && this.flag(c.requireNot)) return;
        const dis = !!c.requireItem && !this.has(c.requireItem);
        choices.push({ text: dis && c.disabledText ? c.disabledText : c.text, disabled: dis, hint: '' });
        d.choiceMap.push(i);
      });
      if (!choices.length) choices = null;
    }
    G.ui.dialogue.show({ speaker: n.speaker || '', text: lines[d.line] || '', choices, index: d.line });
    if (G.audio) G.audio.play('voice_blip', { pitch: 0.8 + ((n.speaker || '').length % 5) * 0.08, volume: 0.5 });
  }

  dialogueNext() {
    const d = this.dialogue;
    if (!d) return;
    const lines = this._lines(d.node);
    if (d.line < lines.length - 1) {
      d.line++;
      this._show();
      return;
    }
    if (d.node.choices && d.node.choices.length) return;
    this._enter(d.node.next || 'end');
  }

  dialogueChoose(i) {
    const d = this.dialogue;
    if (!d || !d.node || !d.node.choices) return;
    const c = d.node.choices[d.choiceMap[i]];
    if (!c || (c.requireItem && !this.has(c.requireItem))) return;
    this._apply(c);
    if (!this.dialogue) return;
    this._enter(c.next || 'end');
  }

  _end() {
    const d = this.dialogue;
    if (!d) return;
    this.dialogue = null;
    if (G.ui && G.ui.dialogue) G.ui.dialogue.hide();
    bus.emit(EV.DIALOGUE_END, { id: d.id, npc: d.npcId });
    this.setGameState('playing');
    d.resolve();
  }

  readNote(id) {
    const n = this.data.NOTES ? this.data.NOTES[id] : null;
    if (!n || this.reading || this.dialogue) return;
    if (!this.notes.includes(id)) this.notes.push(id);
    for (const c of n.unlockCodex || []) this.unlockCodex(c);
    if (G.audio) G.audio.play('pickup_note');
    if (G.ui && G.ui.showNote) {
      this.reading = true;
      this.setGameState('dialogue');
      Promise.resolve(G.ui.showNote(n)).then(() => this.noteClosed());
    }
  }

  noteClosed() {
    if (!this.reading) return;
    this.reading = false;
    if (!this.dialogue) this.setGameState('playing');
  }

  unlockCodex(id) {
    if (!this.codex.includes(id)) this.codex.push(id);
  }

  buyUpgrade(id) {
    const u = this.data.UPGRADES ? this.data.UPGRADES[id] : null;
    if (!u) return false;
    const lvl = this.upgrades[id] || 0;
    if (lvl >= (u.max || 1)) return false;
    const cost = u.cost[lvl];
    if (this.cogs() < cost) {
      if (G.audio) G.audio.play('ui_error');
      return false;
    }
    this.take('cogs', cost);
    this.upgrades[id] = lvl + 1;
    if (id === 'up_health' && G.player) {
      G.player.maxHealth += 25;
      G.player.health += 25;
    }
    if (G.audio) G.audio.play('ui_objective');
    bus.emit(EV.UI_TOAST, { text: `Улучшено: ${u.name} (ур. ${lvl + 1})`, icon: 'tool' });
    return true;
  }

  ending(id) {
    this.setFlag('end_' + id);
    this.setFlag('ch5_end');
    bus.emit(EV.STORY_ENDING, { id });
  }

  getChapters() {
    return this.chapters;
  }

  getObjectives() {
    return this.objectives();
  }

  getQuests() {
    return (Array.isArray(this.data.QUESTS) ? this.data.QUESTS : []).map((q) => {
      const steps = (q.steps || []).map((s) => ({ text: s.text, done: !!this.flags[s.flag] }));
      return { id: q.id, title: q.title, desc: q.desc, steps, done: !!this.flags[q.finalFlag], started: steps.some((s) => s.done) || !!this.flags[q.finalFlag] };
    });
  }

  getNotes() {
    return this.notes.map((id) => ({ id, ...this.data.NOTES[id] }));
  }

  getCodex() {
    return this.codex.map((id) => ({ id, ...this.data.CODEX[id] })).filter((c) => c.title);
  }

  getInventory() {
    const out = [];
    for (const id of Object.keys(this.inv)) {
      const it = this.data.ITEMS ? this.data.ITEMS[id] : null;
      if (!it) continue;
      out.push({ id, name: it.name, type: it.type, icon: it.icon, desc: it.desc, count: this.inv[id] });
    }
    if (G.weapons && G.weapons.ammoCounts) {
      const a = G.weapons.ammoCounts();
      for (const id of Object.keys(AMMO)) {
        const n = a[AMMO[id]] || 0;
        const it = this.data.ITEMS ? this.data.ITEMS[id] : null;
        if (n > 0 && it) out.push({ id, name: it.name, type: 'ammo', icon: it.icon, desc: it.desc, count: n });
      }
    }
    return out;
  }

  getUpgrades() {
    return Object.keys(this.data.UPGRADES || {}).map((id) => {
      const u = this.data.UPGRADES[id];
      const lvl = this.upgrades[id] || 0;
      return { id, name: u.name, desc: u.desc, level: lvl, max: u.max || 1, cost: lvl < (u.max || 1) ? u.cost[lvl] : null };
    });
  }

  toJSON() {
    return { flags: { ...this.flags }, inv: { ...this.inv }, notes: [...this.notes], codex: [...this.codex], upgrades: { ...this.upgrades }, chapter: this.chapterId };
  }

  fromJSON(d) {
    this.flags = { ...(d.flags || {}) };
    this.inv = { ...(d.inv || {}) };
    this.notes = [...(d.notes || [])];
    this.codex = [...(d.codex || [])];
    this.upgrades = { ...(d.upgrades || {}) };
    this.dialogue = null;
    this.reading = false;
    if (d.chapter) this.setChapter(d.chapter);
  }
}
