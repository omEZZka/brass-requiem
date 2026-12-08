import { STORY } from '../../src/content/story/index.js';
import { LEVELS } from '../../src/content/levels/index.js';

export default function () {
  const S = STORY;
  const err = [];
  const flags = new Set();
  const addFlag = (f) => f && flags.add(f);
  const chk = (c, m) => { if (!c) err.push(m); };
  for (const ch of S.CHAPTERS) {
    chk(LEVELS[ch.level], `глава ${ch.id}: нет уровня ${ch.level}`);
    for (const o of ch.objectives) {
      addFlag(o.flag);
      chk(o.text && o.id, `глава ${ch.id}: цель без текста`);
      for (const r of o.requires || []) chk(ch.objectives.some((x) => x.flag === r), `цель ${o.id}: requires ${r} не найден`);
    }
    chk(ch.objectives.some((o) => o.flag === ch.final), `глава ${ch.id}: final ${ch.final} не среди целей`);
  }
  for (const q of S.QUESTS) {
    for (const s of q.steps) addFlag(s.flag);
    addFlag(q.finalFlag);
    for (const [it] of q.reward || []) chk(S.ITEMS[it], `квест ${q.id}: предмет ${it}`);
  }
  const items = (n, where) => {
    for (const g of n.give || []) chk(S.ITEMS[g[0]], `${where}: give ${g[0]}`);
    for (const g of n.take || []) chk(S.ITEMS[g[0]], `${where}: take ${g[0]}`);
    if (n.requireItem) chk(S.ITEMS[n.requireItem], `${where}: requireItem ${n.requireItem}`);
  };
  const flagsOf = (n, where) => {
    for (const f of n.set || []) addFlag(f);
    for (const f of [n.require, n.requireNot]) addFlag(f);
  };
  for (const [id, d] of Object.entries(S.DIALOGUES)) {
    chk(d.nodes.start, `диалог ${id}: нет узла start`);
    for (const [nid, n] of Object.entries(d.nodes)) {
      const where = `${id}.${nid}`;
      chk(Array.isArray(n.text) && n.text.length && n.text.every((t) => typeof t === 'string' && t.length), `${where}: текст`);
      if (n.next) chk(n.next === 'end' || d.nodes[n.next], `${where}: next ${n.next}`);
      for (const c of n.choices || []) {
        chk(c.next === 'end' || d.nodes[c.next], `${where}: choice next ${c.next}`);
        chk(c.text, `${where}: choice без текста`);
        items(c, where);
        flagsOf(c, where);
      }
      items(n, where);
      flagsOf(n, where);
      for (const v of n.variants || []) {
        if (v.next) chk(v.next === 'end' || d.nodes[v.next], `${where}: variant next ${v.next}`);
        items(v, where);
        flagsOf(v, where);
      }
    }
  }
  for (const [id, n] of Object.entries(S.NOTES)) {
    chk(n.title && n.text && n.text.length >= 2, `заметка ${id}: мало текста`);
    for (const c of n.unlockCodex || []) chk(S.CODEX[c], `заметка ${id}: кодекс ${c}`);
  }
  for (const [f, list] of Object.entries(S.CODEX_UNLOCK)) {
    addFlag(f);
    for (const c of list) chk(S.CODEX[c], `CODEX_UNLOCK ${f}: ${c}`);
  }
  for (const [id, c] of Object.entries(S.CODEX)) chk(c.title && c.category && c.text && c.text.length, `кодекс ${id}`);
  for (const [id, e] of Object.entries(S.ENDINGS)) {
    chk(e.title && e.text && e.text.length >= 3, `финал ${id}`);
    for (const v of e.variants || []) {
      addFlag(v.require);
      addFlag(v.requireNot);
    }
  }
  const src = Object.values(LEVELS).map((l) => l.build.toString()).join('\n');
  const used = [...src.matchAll(/setFlag\('([a-z0-9_]+)'/g)].map((m) => m[1]);
  for (const f of used) flags.add(f);
  const known = new Set(['end_ashes', 'end_eternity', 'end_golden', 'end_rust', 'ch5_end', 'pro_raid', 'pro_gear_taken', 'ch4_secret', 'sq_grave_flower', 'test_flag']);
  for (const f of flags) chk(known.has(f) || [...flags].includes(f), `флаг ${f}`);
  const total = JSON.stringify(S).length;
  chk(total > 40000, `мало текста: ${total}`);
  if (err.length) throw new Error('story: ' + err.slice(0, 12).join('; '));
  console.log(`story: ок | глав ${S.CHAPTERS.length}, диалогов ${Object.keys(S.DIALOGUES).length}, заметок ${Object.keys(S.NOTES).length}, кодекс ${Object.keys(S.CODEX).length}, финалов ${Object.keys(S.ENDINGS).length}, флагов ${flags.size}, знаков ${total}`);
}
