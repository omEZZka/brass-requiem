import { loot } from './common.js';

export default {
  id: 'ch5_heart',
  name: 'Сердце',
  chapter: 'ch5',
  env: { preset: 'interior_cold', fogDensity: 0.012, sunIntensity: 0.1, ambient: 0.4, exposure: 0.95 },
  music: 'sorrow',
  ambience: ['amb_heart', 'amb_tower'],
  build(L) {
    L.room({ x: 0, z: 0, w: 40, d: 40, h: 14, floor: 'marble', wall: 'stone_smooth', ceil: 'iron', name: 'heart' });
    L.spawn({ x: 0, y: 0, z: 17, yaw: 0 });
    L.zone('heart', { min: [-20, 0, -20], max: [20, 14, 20], title: 'Зал Сердца' });
    L.prop('gear', { x: 0, y: 0.1, z: -4, r: 6, teeth: 44, thick: 0.5, axis: 'y', speed: 0.08, spokes: 8, collide: true, mat: 'brass_dark' });
    L.prop('gear', { x: 0, y: 0.1, z: -4, r: 2.2, teeth: 20, thick: 0.6, axis: 'y', speed: -0.24, spokes: 5, mat: 'copper' });
    L.prop('gear_big', { x: 0, y: 7, z: -19.3, r: 5, rotY: 0, speed: 0.1, collide: false });
    L.prop('gear_big', { x: -19.3, y: 7, z: -4, r: 4.5, rotY: Math.PI / 2, speed: -0.12, collide: false });
    L.prop('gear_big', { x: 19.3, y: 7, z: -4, r: 4.5, rotY: -Math.PI / 2, speed: 0.12, collide: false });
    for (const [x, z] of [[-9, -12], [9, -12], [-9, 4], [9, 4], [-14, -4], [14, -4]]) L.prop('generator', { x, y: 0, z, h: 2.6 });
    for (const [x, z] of [[-7, -18], [7, -18], [-7, 12], [7, 12]]) L.prop('pendulum', { x, y: 14, z, len: 9, r: 0.9, speed: 0.7 });
    for (const [x, z] of [[-17, -17], [17, -17], [-17, 17], [17, 17]]) L.prop('statue', { x, y: 0, z, kind: 'founder', h: 3.4 });
    for (const [x, z] of [[-12, -12], [12, -12], [-12, 10], [12, 10], [0, 12], [-16, 2], [16, 2]]) L.prop('lamp_aether', { x, y: 0, z });
    for (const [x, z, r] of [[-19.97, -12, 1.57], [19.97, -12, -1.57], [-19.97, 10, 1.57], [19.97, 10, -1.57]]) L.prop('gear_wall', { x, y: 3, z, r: 1.8, rotY: r });
    L.prop('aether_tank', { x: -5, y: 0, z: -17.5, h: 2.4 });
    L.prop('aether_tank', { x: 5, y: 0, z: -17.5, h: 2.4 });
    L.prop('platform', { x: 0, y: 0.3, z: -15, w: 6, d: 4, h: 0.3, mat: 'brass_dark' });
    L.prop('pipe_run', { points: [[-3, 0.3, -17], [-3, 4, -17], [3, 4, -17], [3, 0.3, -17]], r: 0.16, mat: 'copper' });
    L.npc({ id: 'seraphim', x: 0, y: 0.3, z: -15, yaw: 0, name: 'Мастер Серафим', look: 'seraphim', noTalk: true });
    L.use({ x: 0, y: 1.6, z: -15, r: 4, prompt: () => (L.flag('ch5_boss') ? 'Подойти к Сердцу' : null), onUse: (L2) => L2.dialogue('d_ch5_seraphim') });
    L.npc({ id: 'volfart', x: 0, y: 0, z: -1.5, yaw: 0, name: 'Канцлер Вольфарт', look: 'volfart_human', talk: () => 'd_ch5_volfart' });
    L.prop('box', { x: -6, y: 0, z: 7, w: 0.8, h: 0.9, d: 0.8, mat: 'stone_smooth' });
    L.prop('box', { x: 6, y: 0, z: 7, w: 0.8, h: 0.9, d: 0.8, mat: 'stone_smooth' });
    L.note('n_ch5_1', { x: -6, y: 0.95, z: 7 });
    L.note('n_ch5_2', { x: 6, y: 0.95, z: 7 });
    loot(L, [['medkit', -15, 15], ['medkit', 15, 15], ['ammo_cells', -15, 5, 6], ['ammo_cells', 15, 5, 6], ['ammo_grenades', -10, 16, 2], ['ammo_coils', 10, 16, 12], ['ammo_shells', 0, 18, 12], ['ammo_rivets', -3, 18, 30]]);
    L.marker('ch5_confront', { x: 0, y: 1.6, z: -1.5 });
    L.marker('ch5_boss', { x: 0, y: 1.6, z: -1.5 });
    L.marker('ch5_heart', { x: 0, y: 1.8, z: -15 });
    L.marker('ch5_end', { x: 0, y: 1.8, z: -15 });
    L.onFlag('ch5_boss', () => {
      L.music('boss');
      L.spawnEnemy('boss_volfart', {
        x: 0, y: 0, z: -6, yaw: 0,
        onPhase: (ph) => {
          for (const [x, z] of [[-12, -14], [12, -14], [0, 12]]) L.spawnEnemy('drone', { x, y: 0, z });
          L.hint(ph === 2 ? 'Вольфарт призывает Стрекоз!' : 'Вольфарт переходит к лучам. Уходите с линии огня!');
        },
        onDeath: () => {
          L.setFlag('ch5_heart');
          L.music('sorrow');
          L.hint('Вольфарт повержен. Подойдите к Сердцу.');
          for (const e of G_enemies().list.slice()) G_enemies().kill(e);
        },
      });
    });
    L.poi('heart', { x: 0, y: 0, z: 18, yaw: 0, pitch: 0.1 });
    L.poi('core', { x: 6, y: 0, z: 6, yaw: 0.6, pitch: 0 });
    L.poi('seraphim', { x: 0, y: 0.3, z: -10, yaw: 0, pitch: 0 });
  },
};

function G_enemies() {
  return globalThis.G.enemies;
}
