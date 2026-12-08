import { RNG } from '../../core/mathutil.js';
import { lamp, pipesCeil, clutter, loot } from './common.js';

export default {
  id: 'ch1_rust',
  name: 'Ржавый ярус',
  chapter: 'ch1',
  env: { preset: 'overcast_industrial', fogDensity: 0.016, sunIntensity: 0.45, ambient: 0.45, exposure: 0.95 },
  music: 'explore',
  ambience: ['amb_steam', 'amb_machinery'],
  build(L) {
    const rng = new RNG(21);
    const H = L.room({ x: 0, z: 0, w: 16, d: 12, h: 5, floor: 'stone_blocks', wall: 'brick_red', ceil: 'iron', beams: true, doors: [{ side: 'n', at: 0, w: 3, h: 3 }], windows: [{ side: 'e', at: -2.5, y: 1.6 }, { side: 'e', at: 2.5, y: 1.6 }, { side: 'w', at: 0, y: 1.6, w: 2 }], name: 'boiler' });
    L.room({ x: 0, z: -16.3, w: 3.4, d: 20, h: 3.2, floor: 'stone_dark', wall: 'stone_dark', ceil: 'stone_dark', omit: ['s', 'n'], name: 'tunnel' });
    const Y = L.room({ x: 0, z: -36.3, w: 24, d: 20, h: 7, floor: 'cobble', wall: 'brick_dark', noCeil: true, doors: [{ side: 's', at: 0, w: 3.4, h: 3.2 }, { side: 'n', at: 0, w: 3, h: 3 }], name: 'yard' });
    const S = L.room({ x: 0, z: -56.3, w: 20, d: 20, h: 6, floor: 'concrete', wall: 'stone_blocks', ceil: 'iron', beams: true, omit: ['s'], doors: [{ side: 'n', at: -5, w: 1.4, h: 2.3 }, { side: 'n', at: 6, w: 1.4, h: 2.3 }, { side: 'e', at: 0, w: 1.6, h: 2.4 }], name: 'hall' });
    L.room({ x: -5, z: -69.3, w: 8, d: 6, h: 3.5, floor: 'wood_planks', wall: 'plaster', ceil: 'wood_dark', omit: ['s'], name: 'control' });
    L.room({ x: 6, z: -69.3, w: 8, d: 6, h: 3.5, floor: 'parquet', wall: 'wood_panel', ceil: 'wood_dark', omit: ['s'], name: 'office' });
    L.room({ x: 13, z: -56.3, w: 5.4, d: 4, h: 3.5, floor: 'steel_dark', wall: 'iron_rusty', ceil: 'iron', omit: ['w'], name: 'sluice' });

    L.door({ id: 'd_tunnel', at: H.doors.n[0], model: 'gate_bars', locked: true, flag: 'ch1_station', auto: false, lockedText: 'Крот откроет проход' });
    L.door({ id: 'd_yard', at: Y.doors.s[0], model: 'door_metal' });
    L.door({ id: 'd_hall', at: Y.doors.n[0], model: 'door_double' });
    L.door({ id: 'd_control', at: S.doors.n[0], model: 'door_metal' });
    L.door({ id: 'd_office', at: S.doors.n[1], model: 'door_wood' });
    L.door({ id: 'd_sluice', at: S.doors.e[0], model: 'door_metal', locked: true, flag: 'ch1_escape', auto: false, lockedText: 'Шлюз заблокирован. Нужно найти Рэта.' });

    L.spawn({ x: 0, y: 0, z: 4.6, yaw: 0 });
    L.zone('boiler', { min: [-8, 0, -6], max: [8, 5, 6], title: 'Котёл — убежище Ржавых' });
    L.zone('tunnel', { min: [-2, 0, -26.3], max: [2, 3, -6.3], title: 'Тоннели' });
    L.zone('yard', { min: [-12, 0, -46.3], max: [12, 8, -26.3], title: 'Двор Перегонной станции' });
    L.zone('hall', { min: [-10, 0, -66.3], max: [10, 6, -46.3], title: 'Перегонная станция' });
    L.soundZone({ min: [-10, 0, -66.3], max: [10, 6, -46.3], ambience: ['amb_machinery', 'amb_heart'] });

    L.prop('boiler', { x: -6.6, y: 0, z: -4.6 });
    L.prop('boiler', { x: 6.6, y: 0, z: -4.6 });
    L.prop('stove', { x: -7.2, y: 0, z: 3, rotY: Math.PI / 2 });
    for (const x of [-5, -2.5, 2.5, 5]) L.prop('cot', { x, y: 0, z: 5.2, rotY: Math.PI });
    L.prop('table', { x: -4.5, y: 0, z: 0.5 });
    L.prop('chair', { x: -4.5, y: 0, z: 1.4, rotY: Math.PI });
    L.prop('table', { x: 4, y: 0, z: 0.8, round: true, w: 1.3 });
    L.prop('stool', { x: 4.8, y: 0, z: 1.3 });
    L.workbench({ x: 6.6, y: 0, z: 2.4, rotY: -Math.PI / 2 });
    L.prop('crate_stack', { x: -6.8, y: 0, z: -1, n: 3 });
    L.prop('barrel', { x: 7.2, y: 0, z: -0.6 });
    L.prop('rug', { x: 0, y: 0, z: 0.5, w: 4, d: 3, mat: 'carpet_green' });
    L.prop('poster', { x: -3, y: 2.4, z: -5.97, kind: 1 });
    L.prop('poster', { x: 3, y: 2.4, z: -5.97, kind: 5 });
    L.prop('banner', { x: -7.97, y: 4.6, z: 0, rotY: Math.PI / 2, mat: 'fabric_green' });
    L.prop('lamp_hanging', { x: -3.5, y: 5, z: 0 });
    L.prop('lamp_hanging', { x: 3.5, y: 5, z: 0 });
    L.prop('lamp_hanging', { x: 0, y: 5, z: -3 });
    L.note('n_ch1_3', { x: -4.5, y: 0.85, z: 0.4 });
    L.npc({ id: 'marika', x: 0, y: 0, z: -2.4, yaw: 0, name: 'Марика Стоун', look: 'marika', talk: () => 'd_ch1_marika' });
    L.npc({ id: 'willem', x: -5.6, y: 0, z: 1.6, yaw: 1.2, name: 'Виллем «Жало»', look: 'willem', talk: () => 'd_ch1_willem' });
    L.npc({ id: 'klein', x: 5.6, y: 0, z: -2.2, yaw: -1.2, name: 'Доктор Кляйн', look: 'klein', talk: () => 'd_ch1_klein' });
    L.npc({ id: 'krot', x: 2.2, y: 0, z: -5, yaw: 0.4, name: 'Корнелий «Крот»', look: 'krot', talk: () => 'd_ch1_krot' });
    L.npc({ id: 'mimi', x: 3.2, y: 0, z: 3.6, yaw: -0.6, name: 'Мими', look: 'mimi', talk: () => 'd_ch1_mimi' });
    L.npc({ id: 'ilza', x: -3.8, y: 0, z: -3.6, yaw: 0.6, name: 'Ильза', look: 'ilza', talk: () => 'd_ch1_ilza' });

    pipesCeil(L, -1.3, 1.3, -16.3, 2.9, 0.13);
    for (const z of [-9, -14, -19, -24]) L.prop('lamp_wall', { x: 1.67, y: 2.2, z, rotY: -Math.PI / 2 });
    L.prop('steam_vent', { x: -1.1, y: 0, z: -12, rate: 0.8 });
    L.prop('steam_vent', { x: 1.1, y: 0, z: -21, rate: 0.8 });
    L.prop('valve_wheel', { x: -1.67, y: 0, z: -17, rotY: Math.PI / 2 });
    L.enemy('hound', { x: 0, y: 0, z: -17 });
    L.enemy('hound', { x: 0.5, y: 0, z: -23 });

    for (const [x, z] of [[-9, -30], [9, -30], [-9, -42], [9, -42]]) L.prop('lamp_post', { x, y: 0, z });
    L.prop('tank', { x: -9.5, y: 0, z: -36, r: 1.4, h: 4.5 });
    L.prop('tank_h', { x: 8.5, y: 0, z: -44, len: 5, r: 1.1 });
    L.prop('crane', { x: 8, y: 0, z: -32, h: 6, arm: 5, rotY: 2.4 });
    L.prop('cart', { x: -6, y: 0, z: -31, rotY: 0.6 });
    L.prop('manhole', { x: 2, y: 0, z: -34 });
    L.prop('manhole', { x: -3, y: 0, z: -41 });
    L.prop('fence', { x: -5, y: 0, z: -38, len: 6, rotY: Math.PI / 2 });
    L.prop('fence', { x: 5, y: 0, z: -38, len: 6, rotY: Math.PI / 2 });
    clutter(L, rng, -11, -45, -6, -29, 7);
    clutter(L, rng, 6, -45, 11, -29, 6);
    L.enemy('guard', { x: -4, y: 0, z: -33, yaw: 0, patrol: [[-4, -33], [4, -33], [4, -41], [-4, -41]] });
    L.enemy('guard', { x: 6, y: 0, z: -40, yaw: 3, patrol: [[6, -40], [6, -30]] });
    L.enemy('guard', { x: -7, y: 0, z: -44, yaw: 1.5, patrol: [[-7, -44], [0, -44]] });
    L.enemy('sentry', { x: 3.2, y: 0, z: -45.2, yaw: 0 });
    L.enemy('drone', { x: 0, y: 0, z: -36 });

    for (let i = 0; i < 5; i++) {
      const z = -50 - i * 3;
      L.prop('cage', { x: -8.2, y: 0, z, rotY: Math.PI / 2 });
      if (i !== 2) L.prop('cage', { x: 8.2, y: 0, z, rotY: -Math.PI / 2 });
    }
    L.prop('cage', { x: 0, y: 0, z: -64.6, w: 2.6, h: 2.6, d: 2.4 });
    L.npc({ id: 'rat', x: 0, y: 0, z: -64.6, yaw: 0, name: 'Гедеон Рэт', look: 'rat', talk: () => 'd_ch1_rat' });
    L.npc({ id: 'p1', x: -8.2, y: 0, z: -53, yaw: Math.PI / 2, name: 'Узник', look: 'prisoner', talk: () => 'd_ch1_prisoner' });
    L.npc({ id: 'p2', x: 8.2, y: 0, z: -59, yaw: -Math.PI / 2, name: 'Узник', look: 'prisoner', talk: () => 'd_ch1_prisoner' });
    L.prop('control_panel', { x: -5, y: 0, z: -71.5 });
    L.lever({ id: 'cells', x: -7.8, y: 0, z: -70, rotY: Math.PI / 2, flag: 'ch1_freed', prompt: 'Открыть клетки', onUse: (L2) => { L2.toast('Клетки открыты. Поднята тревога!'); L2.sound('alarm'); L2.music('combat'); } });
    L.terminal({ x: -2.4, y: 0, z: -71.4, rotY: Math.PI, title: 'Журнал выкачки', text: ['СТАНЦИЯ № 4. ВЫКАЧКА ИДЁТ ПО ПЛАНУ.', 'СЕКТОР А: 114. СЕКТОР Б: 97. СЕКТОР В: 83.', 'ПОДАЧА ЭФИРА В ЗЕНИТ: НЕПРЕРЫВНАЯ.'] });
    L.note('n_ch1_1', { x: -6.5, y: 0.9, z: -67.2 });
    L.prop('desk', { x: 6, y: 0, z: -71.4, rotY: Math.PI });
    L.prop('cabinet', { x: 9.4, y: 0, z: -68, rotY: -Math.PI / 2 });
    L.prop('rug', { x: 6, y: 0, z: -69, w: 3, d: 2 });
    L.prop('lamp_desk', { x: 6.6, y: 0.8, z: -71.4 });
    L.item('music_box', { x: 5.4, y: 0.85, z: -71.4 });
    L.use({ x: 5.4, y: 0.9, z: -71.4, r: 2.2, prompt: () => (L.flag('sq_musicbox_found') ? null : 'Забрать шкатулку'), onUse: (L2) => { L2.give('music_box'); L2.setFlag('sq_musicbox_found'); } });
    L.note('n_ch1_2', { x: 7.2, y: 0.85, z: -71.2 });
    L.chest({ id: 'office_chest', x: 2.8, y: 0, z: -71.5, loot: [['ammo_shells', 8], ['cogs', 30], ['medkit', 1]] });
    L.note('n_ch1_4', { x: 8.2, y: 0, z: -50 });
    for (const [x, z] of [[-5, -50], [5, -50], [-5, -60], [5, -60]]) L.prop('lamp_hanging', { x, y: 6, z, len: 2.2, intensity: 55, distance: 15 });
    L.prop('furnace', { x: -9, y: 0, z: -65.2, rotY: Math.PI / 2 });
    L.prop('engine', { x: 5, y: 0, z: -47.6, w: 2.6, h: 2.2, d: 1.4 });
    L.prop('pump', { x: -6, y: 0, z: -47.6 });
    L.prop('generator', { x: 8.5, y: 0, z: -65.4 });
    L.enemy('guard', { x: -3, y: 0, z: -54, yaw: 0, patrol: [[-3, -54], [3, -54], [3, -60], [-3, -60]] });
    L.enemy('guard', { x: 4, y: 0, z: -62, yaw: 3 });
    L.enemy('guard', { x: -4, y: 0, z: -63, yaw: 2 });
    L.prop('steam_vent', { x: 12, y: 0, z: -57.6, rate: 1.2 });
    L.prop('steam_vent', { x: 14.5, y: 0, z: -55, rate: 1.2 });
    L.prop('lamp_wall', { x: 15.67, y: 2.3, z: -56.3, rotY: -Math.PI / 2, color: 0xff6a1a });
    L.prop('lift_platform', { x: 14.4, y: 0, z: -56.3, w: 2, d: 2 });
    L.use({ x: 14.4, y: 1, z: -56.3, r: 2.4, prompt: () => (L.flag('ch1_escape') ? 'Аварийный шлюз' : null), sound: 'lift_start', onUse: (L2) => L2.endLevel() });

    loot(L, [['ammo_shells', 6.4, 1.4, 6], ['medkit', -6.5, 2.2], ['ammo_rivets', 0.8, -11, 12], ['cogs', -0.8, -20, 12], ['ammo_shells', -10.5, -34, 6], ['medkit', 10.5, -38], ['ammo_rivets', 9.5, -30, 12], ['cogs', -2, -44.5, 15], ['ammo_shells', -8.2, -59, 6], ['ammo_rivets', 8.2, -59.6, 12], ['medkit', 3, -65.5], ['cogs', -8.2, -62, 15], ['ammo_shells', 12.5, -55, 6]]);

    L.marker('ch1_meet', { x: 0, y: 1.5, z: -2.4 });
    L.marker('ch1_shotgun', { x: -5.6, y: 1.5, z: 1.6 });
    L.marker('ch1_station', { x: 2.2, y: 1.5, z: -5 });
    L.marker('ch1_find_rat', { x: 0, y: 1.5, z: -63.2 });
    L.marker('ch1_freed', { x: -7.8, y: 1, z: -70 });
    L.marker('ch1_escape', { x: 10.5, y: 1.2, z: -56.3 });
    L.marker('ch1_end', { x: 14.4, y: 1, z: -56.3 });

    L.onFlag('ch1_station', () => L.toast('Проход открыт'));
    L.onFlag('ch1_freed', () => {
      L.spawnEnemy('guard', { x: -6, y: 0, z: -40 });
      L.spawnEnemy('guard', { x: 6, y: 0, z: -40 });
      L.spawnEnemy('drone', { x: 0, y: 0, z: -48 });
    });
    L.onFlag('ch1_find_rat', () => {
      L.setFlag('ch1_escape');
      L.music('tension');
      L.hint('Рэт мёртв. Уходите через аварийный шлюз на востоке зала.');
      L.spawnEnemy('guard', { x: 12, y: 0, z: -56.3, yaw: -Math.PI / 2 });
      L.spawnEnemy('hound', { x: 6, y: 0, z: -58 });
      L.sound('steam_burst');
    });
    L.poi('boiler', { x: 0, y: 0, z: 5, yaw: 0, pitch: 0 });
    L.poi('tunnel', { x: 0, y: 0, z: -8, yaw: 0, pitch: 0 });
    L.poi('yard', { x: 0, y: 0, z: -28, yaw: 0, pitch: 0.05 });
    L.poi('hall', { x: 0, y: 0, z: -48, yaw: 0, pitch: 0 });
    L.poi('rat', { x: 0, y: 0, z: -61, yaw: 0, pitch: 0 });
    L.poi('sluice', { x: 11, y: 0, z: -56.3, yaw: -Math.PI / 2, pitch: 0 });
    void lamp;
  },
};
