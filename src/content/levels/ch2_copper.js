import { RNG } from '../../core/mathutil.js';
import { pipesCeil, clutter, loot } from './common.js';

export default {
  id: 'ch2_copper',
  name: 'Медный пояс',
  chapter: 'ch2',
  env: { preset: 'overcast_industrial', fogDensity: 0.014, sunIntensity: 0.45, ambient: 0.45, exposure: 0.95 },
  music: 'explore',
  ambience: ['amb_market', 'amb_machinery'],
  build(L) {
    const rng = new RNG(31);
    const M = L.room({ x: 0, z: 0, w: 30, d: 24, h: 7, floor: 'cobble', wall: 'brick_red', noCeil: true, doors: [{ side: 'n', at: 0, w: 4, h: 4 }], name: 'market' });
    const Y = L.room({ x: 0, z: -24, w: 20, d: 24, h: 7, floor: 'gravel', wall: 'brick_dark', noCeil: true, doors: [{ side: 's', at: 0, w: 4, h: 4 }, { side: 'n', at: 0, w: 3, h: 3 }], name: 'yard' });
    const F = L.room({ x: 0, z: -49, w: 26, d: 26, h: 7, floor: 'concrete', wall: 'stone_blocks', ceil: 'iron', beams: true, omit: ['s'], doors: [{ side: 'n', at: 8, w: 1.4, h: 2.3 }, { side: 'n', at: -8, w: 1.4, h: 2.3 }, { side: 'w', at: 0, w: 3, h: 3 }], name: 'factory' });
    L.room({ x: 8, z: -65, w: 8, d: 6, h: 3.5, floor: 'parquet', wall: 'wood_panel', ceil: 'wood_dark', omit: ['s'], name: 'office' });
    L.room({ x: -8, z: -65, w: 4, d: 6, h: 3.5, floor: 'steel_dark', wall: 'iron', ceil: 'iron', omit: ['s'], name: 'vault' });
    const D = L.room({ x: -19.3, z: -49, w: 12, d: 14, h: 7, floor: 'cobble', wall: 'brick_dark', noCeil: true, omit: ['e'], name: 'dock' });

    L.door({ id: 'd_yard', at: M.doors.n[0], model: 'gate_bars', locked: true, key: 'pass_factory', auto: false, lockedText: 'Пост Гильдии. Нужен пропуск рабочего.' });
    L.door({ id: 'd_factory', at: Y.doors.n[0], model: 'door_double' });
    L.door({ id: 'd_office', at: F.doors.n[0], model: 'door_wood' });
    L.door({ id: 'd_vault', at: F.doors.n[1], model: 'door_metal', locked: true, key: 'key_vault', auto: false, lockedText: 'Хранилище. Нужен ключ управляющего.' });
    L.door({ id: 'd_dock', at: F.doors.w[0], model: 'door_double' });

    L.spawn({ x: 0, y: 0, z: 9, yaw: 0 });
    L.zone('market', { min: [-15, 0, -12], max: [15, 8, 12], title: 'Медный рынок' });
    L.zone('yard', { min: [-10, 0, -36], max: [10, 8, -12], title: 'Грузовой двор' });
    L.zone('factory', { min: [-13, 0, -62], max: [13, 7, -36], title: 'Мануфактура Вольфарта' });
    L.zone('dock', { min: [-26, 0, -56], max: [-13, 8, -42], title: 'Грузовой док' });
    L.soundZone({ min: [-13, 0, -62], max: [13, 7, -36], ambience: ['amb_machinery', 'amb_steam'] });

    L.prop('fountain', { x: 0, y: 0, z: 0, r: 2 });
    for (const [x, z, r] of [[-9, -7, 0], [9, -7, 0], [-9, 7, Math.PI], [9, 7, Math.PI], [-3, -9.5, 0], [3, -9.5, 0]]) L.prop('market_stall', { x, y: 0, z, rotY: r });
    for (const [x, z] of [[-13, -10], [13, -10], [-13, 10], [13, 10]]) L.prop('lamp_post', { x, y: 0, z });
    L.prop('tram', { x: -11.5, y: 0, z: 3, rotY: Math.PI / 2, len: 6, w: 2.2 });
    L.prop('rail_track', { x: -11.5, y: 0, z: 0, len: 22, rotY: Math.PI / 2 });
    L.prop('street_clock', { x: 4, y: 0, z: 4 });
    L.prop('bench', { x: -4, y: 0, z: 4.5, rotY: Math.PI });
    L.prop('bench', { x: 4, y: 0, z: -3.5 });
    L.prop('sign', { x: 6, y: 2.6, z: -11.97, text: 'МЕДНЫЙ РЫНОК', w: 3, h: 0.6 });
    L.prop('sign', { x: 0, y: 4.4, z: -11.97, text: 'МАНУФАКТУРА ВОЛЬФАРТА', w: 4.4, h: 0.6, style: 'wood' });
    L.prop('awning', { x: -9, y: 2.6, z: -11.97, w: 2.6 });
    L.prop('awning', { x: 9, y: 2.6, z: -11.97, w: 2.6, mat: 'fabric_green' });
    L.prop('manhole', { x: -5, y: 0, z: 8 });
    L.prop('manhole', { x: 7, y: 0, z: 2 });
    L.prop('banner', { x: -14.97, y: 6, z: 0, rotY: Math.PI / 2 });
    L.prop('banner', { x: 14.97, y: 6, z: 0, rotY: -Math.PI / 2 });
    clutter(L, rng, -14, -11, 14, 11, 8);
    L.npc({ id: 'schulz', x: 6, y: 0, z: -7.6, yaw: 0, name: 'Господин Шульц', look: 'schulz', talk: () => 'd_ch2_schulz' });
    L.npc({ id: 'w1', x: 3.6, y: 0, z: -8.4, yaw: 0.6, name: 'Рабочий', look: 'worker_m', talk: () => null });
    L.npc({ id: 'w2', x: -8.2, y: 0, z: -5.8, yaw: 0.2, name: 'Торговка', look: 'worker_f', talk: () => null });
    L.note('n_ch2_1', { x: -4, y: 0.5, z: 4.4 });
    L.note('n_ch2_4', { x: 6.6, y: 0.95, z: -8.6 });
    L.chest({ id: 'market_chest', x: -13.6, y: 0, z: 10.5, rotY: 0.8, loot: [['ammo_rivets', 20], ['cogs', 25]] });

    L.prop('crane', { x: 6.5, y: 0, z: -20, h: 6, arm: 5, rotY: 3.6 });
    L.prop('tank_h', { x: -6.5, y: 0, z: -31, len: 5, r: 1.1 });
    L.prop('conveyor', { x: 5.5, y: 0, z: -30, len: 7, rotY: Math.PI / 2 });
    L.prop('lamp_post', { x: -8.5, y: 0, z: -15 });
    L.prop('lamp_post', { x: 8.5, y: 0, z: -15 });
    L.prop('lamp_post', { x: -8.5, y: 0, z: -33 });
    L.prop('lamp_post', { x: 8.5, y: 0, z: -33 });
    clutter(L, rng, -9, -34, 9, -14, 9);
    L.enemy('guard', { x: -3, y: 0, z: -22, yaw: 0, patrol: [[-3, -22], [3, -22], [3, -30], [-3, -30]] });
    L.enemy('guard', { x: 6, y: 0, z: -26, yaw: 3, patrol: [[6, -26], [6, -18]] });
    L.enemy('guard', { x: -6, y: 0, z: -34, yaw: 1.5 });
    L.enemy('sentry', { x: 2.6, y: 0, z: -35, yaw: 0 });

    for (const x of [-6, 0, 6]) {
      L.prop('conveyor', { x, y: 0, z: -49, len: 16, rotY: Math.PI / 2 });
      for (const z of [-42, -49, -56]) L.prop('corpse_automaton', { x: x + 0.1, y: 0.82, z, rotY: rng.range(0, 6) });
    }
    L.prop('engine', { x: -11, y: 0, z: -40, w: 2.8, h: 2.4, d: 1.6, rotY: Math.PI / 2 });
    L.prop('engine', { x: 11, y: 0, z: -40, w: 2.8, h: 2.4, d: 1.6, rotY: Math.PI / 2 });
    L.prop('piston_press', { x: -11, y: 0, z: -58 });
    L.prop('piston_press', { x: 11, y: 0, z: -44 });
    L.prop('furnace', { x: 11.4, y: 0, z: -53, rotY: -Math.PI / 2 });
    L.prop('control_panel', { x: -11.6, y: 0, z: -48, rotY: Math.PI / 2 });
    L.prop('generator', { x: -11, y: 0, z: -53.5 });
    L.prop('workbench', { x: 10.5, y: 0, z: -59.5, rotY: -Math.PI / 2 });
    L.prop('lamp_aether', { x: 9, y: 0, z: -60.5 });
    L.item('wpn_tesla', { x: 10.4, y: 0.95, z: -59.4 });
    L.use({ x: 10.4, y: 1, z: -59.4, r: 2.2, prompt: () => (L.has('wpn_tesla') ? null : 'Взять искровой разрядник'), onUse: (L2) => { L2.give('wpn_tesla'); L2.give('ammo_coils', 12); } });
    for (const [x, z] of [[-6, -40], [6, -40], [-6, -58], [6, -58], [0, -49]]) L.prop('lamp_hanging', { x, y: 7, z, len: 2.6, intensity: 60, distance: 16 });
    pipesCeil(L, -12.5, 12.5, -37, 6.6, 0.16);
    L.use({ x: -11.2, y: 1.2, z: -48, r: 2.4, prompt: () => 'Терминал цеха', sound: 'terminal_on', onUse: (L2) => L2.dialogue('d_ch2_sabotage') });
    L.npc({ id: 'worker', x: 2.2, y: 0, z: -42.6, yaw: 0.4, name: 'Рабочий', look: 'worker_m', talk: () => 'd_ch2_worker' });
    L.enemy('guard', { x: -3, y: 0, z: -44, yaw: 0, patrol: [[-3, -44], [3, -44], [3, -55], [-3, -55]] });
    L.enemy('guard', { x: 9, y: 0, z: -50, yaw: 3, patrol: [[9, -50], [9, -57]] });
    L.enemy('guard', { x: -9, y: 0, z: -56, yaw: 1 });
    L.enemy('guard', { x: 8, y: 0, z: -60.5, yaw: 0 });
    L.enemy('drone', { x: 0, y: 0, z: -50 });
    L.enemy('drone', { x: 6, y: 0, z: -45 });
    L.enemy('hound', { x: -8, y: 0, z: -45 });

    L.prop('desk', { x: 8, y: 0, z: -67.2, rotY: Math.PI });
    L.prop('cabinet', { x: 11.4, y: 0, z: -64.5, rotY: -Math.PI / 2 });
    L.prop('rug', { x: 8, y: 0, z: -65, w: 3, d: 2 });
    L.prop('lamp_desk', { x: 8.6, y: 0.8, z: -67.2 });
    L.prop('painting', { x: 8, y: 2.2, z: -67.97, kind: 3 });
    L.item('key_vault', { x: 7.4, y: 0.85, z: -67.2 });
    L.use({ x: 7.4, y: 0.9, z: -67.2, r: 2.2, prompt: () => (L.has('key_vault') ? null : 'Взять ключ от хранилища'), onUse: (L2) => L2.give('key_vault') });
    L.note('n_ch2_2', { x: 8.4, y: 0.85, z: -67.4 });
    L.enemy('guard', { x: 9.5, y: 0, z: -64, yaw: 3.5 });
    L.prop('chest', { x: -8, y: 0, z: -66.8, w: 1.0 });
    L.item('gear_seraph_2', { x: -8, y: 0.4, z: -65 });
    L.use({ x: -8, y: 1, z: -65, r: 2.2, prompt: () => (L.flag('ch2_vault') ? null : 'Взять Шестерню Серафима'), sound: 'pickup_gear', onUse: (L2) => { L2.give('gear_seraph_2'); L2.setFlag('ch2_vault'); } });
    L.note('n_ch2_3', { x: -9.2, y: 0, z: -63.5 });
    L.prop('lamp_aether', { x: -6.4, y: 0, z: -67 });

    L.prop('crane', { x: -22, y: 0, z: -44, h: 6, arm: 5, rotY: 0.6 });
    L.prop('tank', { x: -24, y: 0, z: -54, r: 1.3, h: 4 });
    L.prop('airship', { x: -34, y: 7, z: -49, len: 16, r: 2.8, rotY: Math.PI / 2 });
    clutter(L, rng, -24, -55, -15, -43, 6);
    L.prop('lift_platform', { x: -24, y: 0, z: -49, w: 2, d: 2 });
    L.use({ x: -24, y: 1, z: -49, r: 2.4, prompt: () => (L.flag('ch2_vault') ? 'Подняться на Медный рынок' : null), sound: 'lift_start', onUse: (L2) => L2.endLevel() });

    loot(L, [['ammo_rivets', 12, 6, 12], ['ammo_shells', -12, -6, 6], ['medkit', 13, 9], ['ammo_rivets', -8, -20, 12], ['ammo_shells', 8, -28, 6], ['medkit', -8.5, -34.5], ['cogs', 4, -17, 15], ['ammo_coils', 11.5, -57, 6], ['ammo_rivets', -3, -58, 12], ['ammo_shells', 3, -40, 6], ['medkit', 10.5, -66], ['cogs', -9.4, -67.2, 20], ['ammo_shells', -16, -46, 6], ['medkit', -17, -53], ['ammo_rivets', -23, -52, 12]]);

    L.marker('ch2_find_schulz', { x: 6, y: 1.5, z: -7.6 });
    L.marker('ch2_enter', { x: 0, y: 1.5, z: -12.3 });
    L.marker('ch2_office', { x: 8, y: 1.5, z: -61.4 });
    L.marker('ch2_vault', { x: -8, y: 1.5, z: -61.4 });
    L.marker('ch2_sabotage', { x: -11.2, y: 1.3, z: -48 });
    L.marker('ch2_escape', { x: -13.6, y: 1.5, z: -49 });
    L.marker('ch2_end', { x: -24, y: 1, z: -49 });

    L.onFlag('ch2_enter', () => L.music('tension'));
    L.onFlag('ch2_office', () => L.toast('Ключ от хранилища у управляющего'));
    L.onFlag('ch2_sabotage', () => {
      L.music('combat');
      L.hint('Эфиропровод взорван. Рабочие свободны — и надзиратель уже идёт.');
      for (const z of [-42, -49, -56]) L.sound('explosion_big');
      L.spawnEnemy('guard', { x: -10, y: 0, z: -44 });
      L.spawnEnemy('guard', { x: -10, y: 0, z: -54 });
    });
    L.onFlag('ch2_vault', () => {
      L.setFlag('ch2_escape');
      L.music('boss');
      L.hint('Шестерня у вас. Пробивайтесь к грузовому доку на западе.');
      L.spawnEnemy('heavy', { x: -20, y: 0, z: -49, yaw: Math.PI / 2 });
      L.spawnEnemy('guard', { x: -17, y: 0, z: -45 });
      L.spawnEnemy('drone', { x: -18, y: 0, z: -53 });
    });
    L.poi('market', { x: 0, y: 0, z: 10, yaw: 0, pitch: 0.05 });
    L.poi('yard', { x: 0, y: 0, z: -14, yaw: 0, pitch: 0 });
    L.poi('factory', { x: 0, y: 0, z: -38, yaw: 0, pitch: 0 });
    L.poi('office', { x: 8, y: 0, z: -63, yaw: 0, pitch: 0 });
    L.poi('vault', { x: -8, y: 0, z: -63.5, yaw: 0, pitch: 0 });
    L.poi('dock', { x: -14, y: 0, z: -49, yaw: Math.PI / 2, pitch: 0 });
  },
};
