import { RNG } from '../../core/mathutil.js';
import { lamp, pipesCeil, loot } from './common.js';

export default {
  id: 'prologue',
  name: 'Мастерская',
  chapter: 'prologue',
  env: { preset: 'sunset_amber', fogDensity: 0.014, sunIntensity: 0.5, ambient: 0.4, exposure: 0.95 },
  music: 'explore',
  ambience: ['amb_steam', 'amb_drip'],
  build(L) {
    const rng = new RNG(11);
    const W = L.room({ x: 0, z: 0, w: 10, d: 8, h: 4, floor: 'wood_planks', wall: 'plaster', ceil: 'wood_dark', wainscot: 'wood_panel', beams: true, cornice: true, doors: [{ side: 'n', at: 0 }, { side: 's', at: -2.5 }], windows: [{ side: 's', at: 2 }, { side: 'e', at: 0, w: 1.8 }, { side: 'w', at: -1.5, w: 1.6 }], name: 'workshop' });
    L.room({ x: 0, z: -7.3, w: 5, d: 6, h: 3.2, floor: 'stone_blocks', wall: 'brick_dark', ceil: 'wood_dark', omit: ['s'], name: 'storage' });
    L.room({ x: -2.5, z: 6.3, w: 4, d: 4, h: 3.4, floor: 'cobble', wall: 'brick_dark', ceil: 'wood_dark', omit: ['n'], name: 'porch' });
    const Y = -3.4;
    const C = L.room({ x: 0, z: -14.3, y: Y, w: 7, d: 6, h: 3.2, floor: 'stone_blocks', wall: 'stone_dark', ceil: 'stone_dark', doors: [{ side: 'n', at: 0 }], name: 'cellar' });
    const T1 = L.room({ x: 0, z: -23.45, y: Y, w: 3.4, d: 11.7, h: 3, floor: 'stone_dark', wall: 'stone_dark', ceil: 'stone_dark', omit: ['s'], doors: [{ side: 'n', at: 0, w: 3.2, h: 2.8 }], name: 'tunnel' });
    L.room({ x: 0, z: -31.3, y: Y, w: 3.4, d: 4, h: 3, floor: 'stone_dark', wall: 'stone_dark', ceil: 'stone_dark', omit: ['s', 'n'], doors: [{ side: 'e', at: 0 }], name: 'junction' });
    L.room({ x: 5.5, z: -31.3, y: Y, w: 7, d: 4, h: 3, floor: 'stone_blocks', wall: 'brick_dark', ceil: 'stone_dark', omit: ['w'], name: 'lever' });
    L.room({ x: 0, z: -41.3, y: Y, w: 3.4, d: 16, h: 3, floor: 'stone_dark', wall: 'stone_dark', ceil: 'stone_dark', omit: ['s'], name: 'tunnel2' });

    L.door({ id: 'd_store', at: W.doors.n[0], model: 'door_wood' });
    L.door({ id: 'd_front', at: W.doors.s[0], model: 'door_wood' });
    L.door({ id: 'd_cellar', at: C.doors.n[0], model: 'door_metal' });
    L.door({ id: 'gate', at: T1.doors.n[0], model: 'gate_bars', flag: 'pro_grate', auto: false, lockedText: 'Решётка опущена. Нужен рычаг.' });

    L.spawn({ x: 0.5, y: 0, z: 2.6, yaw: 0 });
    L.zone('workshop', { min: [-5, 0, -4], max: [5, 4, 4], title: 'Мастерская Гедеона Рэта' });
    L.zone('cellar', { min: [-3.5, Y, -17.3], max: [3.5, Y + 3, -11.3], title: 'Подвал' });
    L.zone('tunnels', { min: [-2, Y, -50], max: [9, Y + 3, -17.3], title: 'Паровые тоннели' });
    L.soundZone({ min: [-3.5, Y, -17.3], max: [3.5, Y + 3, -11.3], ambience: ['amb_drip', 'amb_machinery'] });

    L.prop('workbench', { x: 3.4, y: 0, z: -3.3 });
    L.prop('desk', { x: -4.2, y: 0, z: 2.4, rotY: Math.PI / 2 });
    L.prop('table', { x: 0, y: 0, z: 0.6, round: true, w: 1.3 });
    L.prop('chair', { x: -0.9, y: 0, z: 0.8, rotY: Math.PI / 2 });
    L.prop('chair', { x: 0.9, y: 0, z: 0.2, rotY: -Math.PI / 2 });
    L.prop('shelf', { x: 4.5, y: 0, z: 2.2, rotY: -Math.PI / 2 });
    L.prop('table', { x: -4.1, y: 0, z: -3.2, w: 0.9, d: 0.6, h: 0.75 });
    L.prop('gramophone', { x: -4.1, y: 0.75, z: -3.2, rotY: 0.6 });
    L.prop('music_box', { x: 3.0, y: 0.92, z: -3.2, rotY: -0.3 });
    L.prop('rug', { x: 0, y: 0, z: 0.6, w: 3.2, d: 2.4 });
    L.prop('crate', { x: 4.1, y: 0, z: 3.2, size: 0.8 });
    L.prop('crate_stack', { x: 3.2, y: 0, z: 3.3, n: 2 });
    L.prop('barrel', { x: -4.3, y: 0, z: 3.4 });
    L.prop('bookshelf', { x: -2.4, y: 0, z: -3.6 });
    L.prop('poster', { x: 2.6, y: 2.3, z: -3.97, kind: 0 });
    L.prop('painting', { x: -4.97, y: 2.3, z: 1.2, rotY: Math.PI / 2, kind: 0 });
    L.prop('blueprint_board', { x: 4.97, y: 2.1, z: -2.0, rotY: -Math.PI / 2, kind: 1 });
    L.prop('lamp_hanging', { x: 0, y: 4, z: 0.5 });
    L.prop('lamp_desk', { x: -4.2, y: 0.8, z: 1.8 });
    L.prop('candle', { x: 0.1, y: 0.8, z: 0.5 });
    L.prop('papers', { x: -4.2, y: 0.81, z: 2.6 });
    L.prop('stove', { x: 4.3, y: 0, z: -0.2, rotY: -Math.PI / 2 });
    L.note('n_pro_1', { x: -4.2, y: 0.85, z: 2.9 });
    L.prop('shelf', { x: -2.2, y: 0, z: -7.3, rotY: Math.PI / 2 });
    L.prop('crate_stack', { x: 1.6, y: 0, z: -5.6, n: 3 });
    L.prop('barrel', { x: -1.8, y: 0, z: -9.6 });
    L.prop('lamp_wall', { x: 2.47, y: 2.2, z: -7.3, rotY: -Math.PI / 2 });
    L.prop('lift_platform', { x: 1.2, y: 0, z: -9.2, w: 1.6, d: 1.6 });
    L.lift({ id: 'hatch', x: 1.2, y: 0, z: -9.2, w: 1.6, d: 1.6, to: { x: 1.2, y: Y, z: -13, yaw: 0 }, label: 'Спуститься в подвал', key: 'key_cellar', lockedText: 'Люк заперт. Нужен ключ.', flag: 'pro_cellar' });
    L.prop('lamp_wall', { x: -3.7, y: 2.3, z: 6.3, rotY: Math.PI / 2 });
    L.prop('bench', { x: -3.9, y: 0, z: 7.6, rotY: Math.PI / 2 });
    L.note('n_pro_2', { x: -3.0, y: 0, z: 7.6 });

    L.npc({ id: 'rat', x: -1.6, y: 0, z: -1.4, yaw: 0.9, name: 'Гедеон Рэт', look: 'rat', talk: (L2) => (L2.flag('pro_fix_box') ? 'd_pro_rat_box' : 'd_pro_rat') });
    L.use({ x: 4.0, y: 0.95, z: -3.2, r: 2.0, prompt: () => (L.flag('pro_gear_taken') ? null : 'Взять шестерёнку из ящика'), onUse: (L2) => { L2.setFlag('pro_gear_taken'); L2.toast('Шестерёнка с тремя зубцами'); } });
    L.use({ x: 3.0, y: 1.0, z: -3.2, r: 2.0, prompt: () => (L.flag('pro_fix_box') ? null : L.flag('pro_gear_taken') ? 'Починить шкатулку' : 'Шкатулка. Не хватает шестерёнки'), sound: 'pickup_gear', onUse: (L2) => { if (!L2.flag('pro_gear_taken')) return; L2.setFlag('pro_fix_box'); L2.toast('Шкатулка играет'); } });

    L.prop('boiler', { x: -2.2, y: Y, z: -12.5 });
    L.prop('barrel', { x: 2.8, y: Y, z: -12.2 });
    L.prop('barrel', { x: 2.2, y: Y, z: -11.9 });
    L.prop('shelf', { x: 3.2, y: Y, z: -14.5, rotY: -Math.PI / 2 });
    L.prop('corpse_automaton', { x: -2.4, y: Y, z: -16.2, rotY: 1 });
    L.prop('steam_vent', { x: 1.4, y: Y, z: -15.4, rate: 0.5 });
    L.prop('lamp_wall', { x: -3.47, y: Y + 2.2, z: -14.5, rotY: Math.PI / 2 });
    L.prop('lamp_wall', { x: 3.47, y: Y + 2.2, z: -13.2, rotY: -Math.PI / 2 });
    const g1 = L.enemy('guard', { x: 2.2, y: Y, z: -16, yaw: 2.6 });
    if (g1) g1.hp = 45;

    pipesCeil(L, -1.3, 1.3, -23.45, Y + 2.75, 0.12);
    for (const z of [-19.5, -24, -28]) L.prop('lamp_wall', { x: 1.67, y: Y + 2.2, z, rotY: -Math.PI / 2 });
    L.prop('steam_vent', { x: -1.1, y: Y, z: -21, rate: 0.8 });
    L.prop('valve_wheel', { x: -1.67, y: Y, z: -26, rotY: Math.PI / 2 });
    L.prop('tank', { x: 0.9, y: Y, z: -30, r: 0.7, h: 2.4 });
    L.prop('lamp_aether', { x: -1.2, y: Y, z: -31.3 });
    L.prop('furnace', { x: 8.2, y: Y, z: -31.3, w: 1.6, h: 2.2, d: 1.4, rotY: -Math.PI / 2 });
    L.prop('crate', { x: 4.2, y: Y, z: -32.6, size: 0.9 });
    L.prop('workbench', { x: 5.5, y: Y, z: -29.8 });
    L.lever({ id: 'lever_grate', x: 7.4, y: Y, z: -32.7, rotY: Math.PI, flag: 'pro_grate', onUse: (L2) => { L2.openDoor('gate'); L2.toast('Решётка поднимается'); } });
    pipesCeil(L, -1.3, 1.3, -41.3, Y + 2.75, 0.12);
    for (const z of [-35.5, -41, -46.5]) L.prop('lamp_wall', { x: -1.67, y: Y + 2.2, z, rotY: Math.PI / 2 });
    L.prop('steam_vent', { x: 1.0, y: Y, z: -38, rate: 0.9 });
    L.prop('manhole', { x: -0.6, y: Y, z: -44 });
    L.prop('lift_platform', { x: 0, y: Y, z: -48.3, w: 2, d: 2 });
    L.use({ x: 0, y: Y + 1, z: -48.3, r: 2.4, prompt: () => (L.flag('pro_grate') ? 'Подняться в убежище' : null), sound: 'lift_start', onUse: (L2) => L2.endLevel() });
    L.enemy('drone', { x: 0, y: Y, z: -25.5 });

    loot(L, [['ammo_rivets', 4.2, 1.2, 12], ['ammo_rivets', 2.6, Y, -15.8, 12], ['medkit', -2.6, Y, -13.6], ['ammo_rivets', 0.8, Y, -27.5, 12], ['cogs', 4.6, Y, -30.2, 15], ['ammo_rivets', 6.4, Y, -32.6, 12], ['medkit', 0.6, Y, -36], ['cogs', -0.8, Y, -47, 12]]);

    L.marker('pro_talk_rat', { x: -1.6, y: 1.5, z: -1.4 });
    L.marker('pro_fix_box', { x: 3.0, y: 1.1, z: -3.2 });
    L.marker('pro_gun', { x: -1.6, y: 1.5, z: -1.4 });
    L.marker('pro_cellar', { x: 1.2, y: 1, z: -9.2 });
    L.marker('pro_grate', { x: 7.4, y: Y + 1, z: -32.7 });
    L.marker('pro_end', { x: 0, y: Y + 1, z: -48.3 });

    L.after(1.5, () => L.hint('Движение — левый стик или WASD. Обзор — правая часть экрана или мышь.'));
    L.onFlag('pro_raid', () => {
      L.music('tension');
      L.after(1, () => L.hint('Стражи у двери! Возьмите оружие и уходите через подвал.'));
      L.after(7, () => {
        L.spawnEnemy('guard', { x: -2.5, y: 0, z: 6.6, yaw: Math.PI });
        L.spawnEnemy('guard', { x: -1.4, y: 0, z: 7.4, yaw: Math.PI });
        L.sound('alarm');
        L.music('combat');
      });
    });
    L.onFlag('pro_gun', () => L.after(0.5, () => L.hint('Огонь — ЛКМ или кнопка ОГОНЬ. Перезарядка — R. Действие — E.')));
    L.onFlag('pro_cellar', () => L.music('explore'));
    L.poi('workshop', { x: 0.5, y: 0, z: 3, yaw: 0.2, pitch: -0.05 });
    L.poi('storage', { x: 0, y: 0, z: -5.2, yaw: 0.3, pitch: -0.1 });
    L.poi('cellar', { x: 1.2, y: Y, z: -12.6, yaw: 0.5, pitch: -0.05 });
    L.poi('tunnel', { x: 0, y: Y, z: -18.5, yaw: 0, pitch: 0 });
    L.poi('lever', { x: 3, y: Y, z: -31.3, yaw: -Math.PI / 2, pitch: 0 });
    L.poi('exit', { x: 0, y: Y, z: -45, yaw: 0, pitch: 0 });
    void rng;
  },
};
