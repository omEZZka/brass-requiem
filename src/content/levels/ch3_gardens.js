import { RNG } from '../../core/mathutil.js';
import { clutter, loot } from './common.js';

export default {
  id: 'ch3_gardens',
  name: 'Эфирные сады',
  chapter: 'ch3',
  env: { preset: 'night_garden', fogDensity: 0.012, sunIntensity: 0.5, ambient: 0.5, exposure: 1.0 },
  music: 'calm',
  ambience: ['amb_garden', 'amb_wind'],
  build(L) {
    const rng = new RNG(41);
    L.room({ x: 0, z: 0, w: 28, d: 24, h: 1.2, floor: 'wood_planks', wall: 'iron', noCeil: true, omit: ['n'], name: 'dock' });
    const O = L.room({ x: -8, z: -8, w: 8, d: 6, h: 3.5, floor: 'wood_planks', wall: 'wood_panel', ceil: 'wood_dark', doors: [{ side: 's', at: 0 }], windows: [{ side: 'e', at: 0 }], name: 'office' });
    L.room({ x: 0, z: -32, w: 40, d: 40, h: 3, floor: 'grass', wall: 'hedge', noCeil: true, omit: ['s', 'n', 'e'], name: 'gardens' });
    const A = L.room({ x: 0, z: -62, w: 24, d: 20, h: 7, floor: 'marble', wall: 'plaster', ceil: 'wood_panel', cornice: true, doors: [{ side: 's', at: 0, w: 3, h: 3.4 }], windows: [{ side: 'n', at: -6, w: 2, y: 1.4, h: 2.6 }, { side: 'n', at: 6, w: 2, y: 1.4, h: 2.6 }, { side: 'w', at: 0, w: 2, y: 1.4, h: 2.6 }], name: 'academy' });
    L.room({ x: 28.3, z: -40, w: 16, d: 16, h: 1.2, floor: 'grass', wall: 'iron', noCeil: true, omit: ['w'], name: 'cemetery' });
    L.room({ x: 34, z: -35, w: 3, d: 3, h: 2.6, floor: 'wood_planks', wall: 'wood_dark', ceil: 'wood_dark', doors: [{ side: 's', at: 0, w: 1.2, h: 2.1 }], name: 'shed' });

    L.door({ id: 'd_office', at: O.doors.s[0], model: 'door_wood' });
    L.door({ id: 'd_academy', at: A.doors.s[0], model: 'door_double' });

    L.spawn({ x: 0, y: 0, z: 9, yaw: 0 });
    L.zone('dock', { min: [-14, 0, -12], max: [14, 6, 12], title: 'Пристань дирижаблей' });
    L.zone('gardens', { min: [-20, 0, -52], max: [20, 6, -12], title: 'Эфирные сады' });
    L.zone('academy', { min: [-12, 0, -72], max: [12, 7, -52], title: 'Академия' });
    L.zone('cemetery', { min: [20.3, 0, -48], max: [36.3, 4, -32], title: 'Кладбище' });
    L.soundZone({ min: [-12, 0, -72], max: [12, 7, -52], ambience: ['amb_tower'] });

    L.prop('airship', { x: 11, y: 6, z: 12, len: 16, r: 2.8 });
    L.prop('airship', { x: -24, y: 9, z: -6, len: 20, r: 3.2, rotY: 0.5 });
    L.prop('crane', { x: -11, y: 0, z: 8, h: 5, arm: 4, rotY: -0.6 });
    L.prop('lift_platform', { x: 11, y: 0, z: 6, w: 2, d: 2 });
    L.use({ x: 11, y: 1, z: 6, r: 2.5, prompt: () => (L.flag('ch3_gear') && L.flag('ch3_airkey') ? 'Подняться на дирижабль' : L.flag('ch3_gear') || L.flag('ch3_airkey') ? 'Дирижабль. Нужны шестерня и ключ зажигания' : null), sound: 'lift_start', onUse: (L2) => L2.endLevel() });
    clutter(L, rng, -13, 2, 13, 11, 8);
    for (const [x, z] of [[-13, 11], [13, 11], [-13, -11], [13, -11]]) L.prop('lamp_post', { x, y: 0, z, color: 0x5fe8ff });
    L.prop('sign', { x: -8, y: 3, z: -4.97, text: 'ПРИСТАНЬ', w: 2.4, h: 0.5 });
    L.prop('desk', { x: -8, y: 0, z: -10.3, rotY: Math.PI });
    L.prop('cabinet', { x: -11.4, y: 0, z: -7, rotY: Math.PI / 2 });
    L.prop('lamp_desk', { x: -7.4, y: 0.8, z: -10.3 });
    L.item('key_airship', { x: -8.5, y: 0.85, z: -10.3 });
    L.use({ x: -8.5, y: 0.9, z: -10.3, r: 2.2, prompt: () => (L.flag('ch3_airkey') ? null : 'Взять ключ зажигания'), onUse: (L2) => { L2.give('key_airship'); L2.setFlag('ch3_airkey'); } });
    L.note('n_ch3_4', { x: -8, y: 0.85, z: -10 });
    L.npc({ id: 'krot', x: 4, y: 0, z: -2, yaw: 0.3, name: 'Корнелий «Крот»', look: 'krot', talk: () => 'd_ch3_krot' });
    L.npc({ id: 'willem', x: -3, y: 0, z: 3, yaw: 0.8, name: 'Виллем «Жало»', look: 'willem', talk: () => 'd_ch3_willem' });
    L.enemy('guard', { x: -11, y: 0, z: -3.2, yaw: 0 });
    L.enemy('guard', { x: -5, y: 0, z: -3.2, yaw: 0 });

    L.prop('hedge', { x: -10.75, y: 0, z: -52, len: 18.5, h: 3, thick: 0.7 });
    L.prop('hedge', { x: 10.75, y: 0, z: -52, len: 18.5, h: 3, thick: 0.7 });
    L.prop('hedge', { x: 20.15, y: 0, z: -22, len: 20, h: 3, thick: 0.7, rotY: Math.PI / 2 });
    L.prop('hedge', { x: 20.15, y: 0, z: -50, len: 4, h: 3, thick: 0.7, rotY: Math.PI / 2 });
    L.prop('fence', { x: -17, y: 0, z: -12.1, len: 6, h: 3 });
    L.prop('fence', { x: 17, y: 0, z: -12.1, len: 6, h: 3 });
    for (const [x, z, len, r] of [[-8, -22, 8, 0], [8, -22, 8, 0], [-12, -32, 8, 1.57], [12, -32, 8, 1.57], [0, -42, 10, 0], [-8, -46, 6, 0], [8, -46, 6, 0], [-4, -36, 6, 1.57], [4, -36, 6, 1.57]]) L.prop('hedge', { x, y: 0, z, len, h: 1.6, thick: 1, rotY: r });
    L.prop('fountain', { x: 0, y: 0, z: -30, r: 2.4 });
    L.prop('statue', { x: 0, y: 0, z: -48.5, kind: 'founder' });
    for (const [x, z] of [[-15, -18], [15, -18], [-15, -44], [15, -44], [-6, -28], [6, -28], [-16, -36], [16, -36]]) L.prop('tree', { x, y: 0, z, h: 5 + rng.next() * 2, r: 2 + rng.next(), kind: rng.chance(0.3) ? 'cypress' : 'oak' });
    for (const [x, z] of [[-18, -30], [18, -30], [0, -15], [0, -50]]) L.prop('lamp_aether', { x, y: 0, z });
    for (const [x, z, r] of [[-10, -26, 0.6], [10, -38, 2.4], [0, -20, 3.1]]) L.prop('searchlight', { x, y: 0, z, rotY: r });
    L.prop('bench', { x: -3, y: 0, z: -33 });
    L.prop('bench', { x: 3, y: 0, z: -27, rotY: Math.PI });
    L.prop('planter', { x: -2.2, y: 0, z: -51 });
    L.prop('planter', { x: 2.2, y: 0, z: -51 });
    L.enemy('sentry', { x: -9, y: 0, z: -30, yaw: 0 });
    L.enemy('sentry', { x: 9, y: 0, z: -44, yaw: 3.1 });
    L.enemy('drone', { x: -5, y: 0, z: -20 });
    L.enemy('drone', { x: 6, y: 0, z: -24 });
    L.enemy('drone', { x: -8, y: 0, z: -40 });
    L.enemy('drone', { x: 8, y: 0, z: -48 });
    L.enemy('guard', { x: -3, y: 0, z: -38, yaw: 0, patrol: [[-3, -38], [3, -38], [3, -45], [-3, -45]] });
    L.enemy('guard', { x: 14, y: 0, z: -26, yaw: 3, patrol: [[14, -26], [14, -40]] });

    L.prop('orrery', { x: 0, y: 0, z: -62, r: 1.6 });
    for (let i = 0; i < 5; i++) L.prop('bookshelf', { x: -11.4, y: 0, z: -55 - i * 3.5, rotY: Math.PI / 2 });
    L.prop('statue', { x: -6, y: 0, z: -70.5, kind: 'automaton' });
    L.prop('statue', { x: 6, y: 0, z: -70.5, kind: 'angel' });
    L.prop('telescope', { x: 8, y: 0, z: -67.5, rotY: 0.4 });
    L.prop('desk', { x: 10.5, y: 0, z: -66.6, rotY: Math.PI });
    L.prop('globe', { x: 10, y: 0, z: -60 });
    L.prop('carpet_red', { x: 0, y: 0, z: -57, w: 4, d: 8 });
    L.prop('rug', { x: 0, y: 0, z: -57, w: 4, d: 8 });
    for (const [x, z] of [[-6, -58], [6, -58], [0, -67]]) L.prop('chandelier', { x, y: 7, z });
    L.prop('bench', { x: -5, y: 0, z: -60, rotY: Math.PI / 2 });
    L.prop('bench', { x: 5, y: 0, z: -60, rotY: -Math.PI / 2 });
    L.npc({ id: 'ignis', x: 7, y: 0, z: -64.5, yaw: -0.6, name: 'Профессор Игнис', look: 'ignis', talk: (L2) => (L2.flag('ch3_persuade') ? 'd_ch3_ignis_after' : 'd_ch3_ignis') });
    L.note('n_ch3_1', { x: 10.5, y: 0.85, z: -66.9 });
    L.note('n_ch3_2', { x: -10.8, y: 0, z: -58 });
    L.note('n_ch3_3', { x: -10.8, y: 0, z: -65 });
    L.use({ x: 11, y: 0.9, z: -66.6, r: 2.2, prompt: () => (L.flag('ch3_persuade') || L.has('wpn_aether') ? null : 'Взять эфирную винтовку'), onUse: (L2) => { L2.give('wpn_aether'); L2.give('ammo_cells', 6); } });
    L.chest({ id: 'academy_chest', x: -10.5, y: 0, z: -70.5, rotY: 0.8, loot: [['ammo_cells', 6], ['cogs', 40], ['medkit', 1]] });

    for (let i = 0; i < 10; i++) L.prop('tombstone', { x: 23 + (i % 5) * 2.6, y: 0, z: -36 - Math.floor(i / 5) * 6, rotY: 0 });
    L.prop('statue', { x: 28, y: 0, z: -46.5, kind: 'angel', h: 2.2 });
    L.prop('tree', { x: 24, y: 0, z: -46, kind: 'cypress', h: 5 });
    L.prop('tree', { x: 33, y: 0, z: -33.5, kind: 'cypress', h: 5 });
    L.prop('lamp_aether', { x: 30, y: 0, z: -40 });
    L.npc({ id: 'gardener', x: 31, y: 0, z: -44, yaw: -0.8, name: 'Старый садовник', look: 'gardener', talk: () => 'd_ch3_gardener' });
    L.prop('crate', { x: 34.6, y: 0, z: -35.6, size: 0.7 });
    L.item('brass_flower', { x: 34.6, y: 0.75, z: -35.6 });
    L.use({ x: 34.6, y: 0.9, z: -35.6, r: 2.2, prompt: () => (L.flag('sq_grave_flower') ? null : 'Взять латунный цветок'), onUse: (L2) => { L2.give('brass_flower'); L2.setFlag('sq_grave_flower'); } });
    L.use({ x: 25.6, y: 0.8, z: -42, r: 2.2, prompt: () => (L.flag('sq_grave_done') || !L.has('brass_flower') ? null : 'Положить цветок на могилу'), sound: 'pickup_gear', onUse: (L2) => { L2.take('brass_flower'); L2.setFlag('sq_grave_done'); L2.toast('Цветок лежит на могиле'); } });
    L.enemy('drone', { x: 28, y: 0, z: -38 });

    loot(L, [['ammo_rivets', 12, 4, 12], ['ammo_shells', -12, 5, 6], ['medkit', 6.5, -9.5], ['ammo_cells', 9.5, -62, 3], ['ammo_rivets', -17, -24, 12], ['medkit', 17, -42], ['ammo_shells', -14, -48, 6], ['cogs', 6, -32, 15], ['ammo_cells', -5, -68, 3], ['medkit', 11, -70], ['ammo_rivets', 30, -34, 12], ['cogs', 35, -46.5, 15]]);

    L.marker('ch3_dock', { x: 4, y: 1.5, z: -2 });
    L.marker('ch3_academy', { x: 0, y: 1.5, z: -51.4 });
    L.marker('ch3_ignis', { x: 7, y: 1.5, z: -64.5 });
    L.marker('ch3_gear', { x: 7, y: 1.5, z: -64.5 });
    L.marker('ch3_airkey', { x: -8.5, y: 1, z: -10.3 });
    L.marker('ch3_airship', { x: 11, y: 1, z: 6 });

    L.onFlag('ch3_academy', () => L.music('tension'));
    L.onFlag('ch3_stole', () => {
      L.music('combat');
      L.sound('alarm');
      L.spawnEnemy('guard', { x: -3, y: 0, z: -55 });
      L.spawnEnemy('guard', { x: 3, y: 0, z: -55 });
      L.spawnEnemy('guard', { x: 0, y: 0, z: -50 });
      L.spawnEnemy('drone', { x: -6, y: 0, z: -50 });
      L.spawnEnemy('drone', { x: 6, y: 0, z: -50 });
    });
    L.onFlag('ch3_gear', () => L.music('calm'));
    L.poi('dock', { x: 0, y: 0, z: 10, yaw: 0, pitch: 0.05 });
    L.poi('gardens', { x: 0, y: 0, z: -14, yaw: 0, pitch: 0 });
    L.poi('fountain', { x: 4, y: 0, z: -26, yaw: 0.6, pitch: 0 });
    L.poi('academy', { x: 0, y: 0, z: -54, yaw: 0, pitch: 0.05 });
    L.poi('ignis', { x: 5, y: 0, z: -62, yaw: -0.8, pitch: 0 });
    L.poi('cemetery', { x: 22, y: 0, z: -40, yaw: -Math.PI / 2, pitch: 0 });
  },
};
