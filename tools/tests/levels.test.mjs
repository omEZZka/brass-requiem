import * as THREE from 'three';
import { Game } from '../../src/core/engine.js';
import { G } from '../../src/core/globals.js';
import { LEVELS } from '../../src/content/levels/index.js';
import { STORY } from '../../src/content/story/index.js';

export default async function () {
  const game = new Game(document.createElement('canvas'), { headless: true });
  await game.boot();
  const chapterOf = {};
  for (const ch of STORY.CHAPTERS) chapterOf[ch.level] = ch;
  for (const id of Object.keys(LEVELS)) {
    const ch = chapterOf[id];
    if (ch) G.story.setChapter(ch.id);
    await game.startLevel(id);
    if (G.state !== 'playing') throw new Error(`${id}: не загрузился (${G.state})`);
    const st = G.level.stats;
    const nav = G.level.nav;
    const sp = G.level.spawnPoint;
    const p0 = new THREE.Vector3(sp.x, sp.y, sp.z);
    let reach = 0;
    let total = 0;
    const bad = [];
    for (const m of G.level.markersList) {
      total++;
      const srcs = [p0];
      for (const tp of G.level.teleports) {
        const src = nav.nearestWalkable(new THREE.Vector3(tp.x, tp.y, tp.z), 3);
        if (src) srcs.push(src);
      }
      let path = null;
      const y = Math.round(m.pos.y - 0.9);
      search: for (const r of [0, 0.9, 1.6, 2.4]) {
        for (let a = 0; a < (r ? 8 : 1); a++) {
          const tgt = nav.nearestWalkable(new THREE.Vector3(m.pos.x + Math.cos(a * 0.785) * r, y, m.pos.z + Math.sin(a * 0.785) * r), 1.2);
          if (!tgt) continue;
          for (const src of srcs) {
            path = nav.findPath(src, tgt);
            if (path) break search;
          }
        }
      }
      if (path) reach++;
      else bad.push(m.id + ':нет пути@' + m.pos.x.toFixed(1) + ',' + m.pos.y.toFixed(1) + ',' + m.pos.z.toFixed(1));
    }
    for (let i = 0; i < 30; i++) game.frame(1 / 60);
    const miss = ch ? ch.objectives.filter((o) => !G.story.markers[o.id]).map((o) => o.id) : [];
    console.log(`${id}: мешей ${st.meshes}, треугольников ${st.tris}, коллайдеров ${st.colliders}, врагов ${G.enemies.list.length}, маркеры ${reach}/${total}${miss.length ? ', без маркера: ' + miss.join(',') : ''}${bad.length ? ', недостижимо: ' + bad.join(',') : ''}`);
    if (miss.length) throw new Error(`${id}: цели без маркеров`);
    G.player.health = G.player.maxHealth;
  }
  console.log('levels: ок');
}
