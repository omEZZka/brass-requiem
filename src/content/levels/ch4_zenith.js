import { RNG } from '../../core/mathutil.js';
import { pipesCeil, clutter, loot } from './common.js';

export default {
  id: 'ch4_zenith',
  name: 'Зенит',
  chapter: 'ch4',
  env: { preset: 'golden', fogDensity: 0.01, sunIntensity: 0.35, ambient: 0.4, exposure: 0.95 },
  music: 'tension',
  ambience: ['amb_tower', 'amb_machinery'],
  build(L) {
    const rng = new RNG(51);
    const R = L.room({ x: 0, z: 0, w: 6, d: 6, h: 4, floor: 'steel_dark', wall: 'iron', ceil: 'iron', doors: [{ side: 'n', at: 0, w: 1.8, h: 2.6 }], name: 'hatch' });
    const H = L.room({ x: 0, z: -18.3, w: 30, d: 30, h: 12, floor: 'stone_dark', wall: 'stone_smooth', ceil: 'iron', omit: ['s'], doors: [{ side: 'n', at: -12, w: 2.4, h: 2.8 }, { side: 'n', at: 8, w: 2.6, h: 2.8 }], name: 'hall' });
    L.room({ x: -12, z: -36.6, w: 5, d: 6, h: 3.5, floor: 'stone_dark', wall: 'brick_dark', ceil: 'stone_dark', omit: ['s'], name: 'niche' });
    L.room({ x: 8, z: -53.6, w: 12, d: 40, h: 8, floor: 'marble', wall: 'marble', ceil: 'wood_panel', cornice: true, omit: ['s'], name: 'gallery' });

    L.door({ id: 'd_hall', at: R.doors.n[0], model: 'door_metal' });
    L.door({ id: 'd_secret', at: H.doors.n[0], model: 'door_iris', locked: true, flag: 'ch4_secret', auto: false, lockedText: 'Стена. За ней что-то есть.' });
    L.door({ id: 'd_gate', at: H.doors.n[1], model: 'door_iris', locked: true, flag: 'ch4_clock', auto: false, lockedText: 'Врата Времени. Нужно знать час.' });
    L.keypad({ id: 'gate_pad', x: 10.4, y: 0, z: -33.27, rotY: 0, code: '0315', title: 'Врата Времени', hint: 'Час, когда Серафим остановил часы', flag: 'ch4_clock', onUnlock: (L2) => { L2.toast('Врата открываются'); L2.sound('iris_open'); } });

    L.spawn({ x: 0, y: 0, z: 1.5, yaw: 0 });
    L.zone('hatch', { min: [-3, 0, -3], max: [3, 4, 3], title: 'Служебный шлюз' });
    L.zone('hall', { min: [-15, 0, -33.3], max: [15, 12, -3.3], title: 'Зал Механизмов' });
    L.zone('gallery', { min: [2, 0, -73.6], max: [14, 8, -33.6], title: 'Галерея Вечных' });
    L.soundZone({ min: [2, 0, -73.6], max: [14, 8, -33.6], ambience: ['amb_heart', 'amb_tower'] });

    L.prop('crate_stack', { x: -2, y: 0, z: 2, n: 2 });
    L.prop('locker', { x: 2.5, y: 0, z: -1, rotY: -Math.PI / 2 });
    L.prop('lamp_wall', { x: -2.97, y: 2.3, z: 0, rotY: Math.PI / 2 });
    L.prop('lamp_hanging', { x: 0, y: 4, z: 0.5, intensity: 70, distance: 12 });
    L.prop('lamp_aether', { x: -1.6, y: 0, z: -1.6 });
    L.prop('gear_big', { x: -14.4, y: 5.5, z: -18, r: 3.4, rotY: Math.PI / 2, speed: 0.12 });
    L.prop('gear_big', { x: 14.4, y: 6, z: -12, r: 4, rotY: -Math.PI / 2, speed: -0.1 });
    L.prop('gear_big', { x: 0, y: 6.5, z: -32.7, r: 3.6, rotY: 0, speed: 0.14 });
    L.prop('gear_big', { x: -8, y: 7, z: -32.7, r: 2.4, rotY: 0, speed: -0.2, collide: false });
    L.prop('gear_big', { x: 8, y: 8.5, z: -32.7, r: 2, rotY: 0, speed: 0.24, collide: false });
    for (const [x, z] of [[-6, -10], [6, -22], [0, -28]]) L.prop('pendulum', { x, y: 12, z, len: 8, r: 0.8, speed: 0.9 });
    L.prop('engine', { x: -11, y: 0, z: -7, w: 3, h: 2.6, d: 1.8, rotY: Math.PI / 2 });
    L.prop('engine', { x: 11, y: 0, z: -29.5, w: 3, h: 2.6, d: 1.8, rotY: Math.PI / 2 });
    L.prop('boiler', { x: 12.5, y: 0, z: -6.5 });
    L.prop('boiler', { x: -12.5, y: 0, z: -29 });
    L.prop('piston_press', { x: -12.5, y: 0, z: -10.5 });
    L.prop('tank', { x: 12.6, y: 0, z: -22, r: 1.2, h: 4 });
    L.prop('generator', { x: 5, y: 0, z: -31.5 });
    L.prop('generator', { x: -5, y: 0, z: -5.2 });
    for (const [x, z] of [[-9, -18], [9, -18], [-9, -26], [9, -8], [0, -14], [0, -24]]) L.prop('lamp_aether', { x, y: 0, z });
    pipesCeil(L, -14, 14, -4.5, 11.2, 0.2);
    pipesCeil(L, -14, 14, -32, 11.2, 0.2);
    L.prop('gear', { x: -14.8, y: 2.4, z: -8, r: 1.4, teeth: 22, thick: 0.2, speed: 0.4, axis: 'x', spokes: 6 });
    L.prop('gear', { x: 14.8, y: 2.6, z: -26, r: 1.6, teeth: 24, thick: 0.2, speed: -0.35, axis: 'x', spokes: 6 });
    L.prop('gear_wall', { x: -14.97, y: 2.6, z: -24, r: 1.3, rotY: Math.PI / 2 });
    L.prop('gear_wall', { x: 14.97, y: 2.6, z: -17, r: 1.3, rotY: -Math.PI / 2 });
    L.prop('table', { x: 12.4, y: 0, z: -31.5 });
    L.note('n_ch4_2', { x: 12.4, y: 0.85, z: -31.5 });
    L.prop('lamp_desk', { x: 12.8, y: 0.8, z: -31.2 });
    L.lever({ id: 'secret', x: -13.6, y: 0, z: -31.4, rotY: 0.6, flag: 'ch4_secret', prompt: 'Дёрнуть рычаг', onUse: (L2) => { L2.toast('Стена за шестернёй открывается'); L2.sound('iris_open'); } });
    L.prop('chest', { x: -13.4, y: 0, z: -38.6, w: 0.9 });
    L.item('watch_spring', { x: -12, y: 0.9, z: -37 });
    L.prop('workbench', { x: -12, y: 0, z: -39 });
    L.use({ x: -12, y: 1, z: -38.5, r: 2.2, prompt: () => (L.flag('ch4_spring') ? null : 'Взять часовую пружину'), sound: 'pickup_gear', onUse: (L2) => { L2.give('watch_spring'); L2.setFlag('ch4_spring'); L2.toast('Тайник Серафима'); } });
    L.note('n_ch4_4', { x: -11, y: 0.9, z: -39 });
    L.prop('lamp_aether', { x: -10, y: 0, z: -35.5 });
    clutter(L, rng, -13, -30, 13, -6, 8);
    L.enemy('heavy', { x: 0, y: 0, z: -18, yaw: 0 });
    L.enemy('guard', { x: -6, y: 0, z: -12, yaw: 0, patrol: [[-6, -12], [6, -12], [6, -26], [-6, -26]] });
    L.enemy('guard', { x: 8, y: 0, z: -20, yaw: 3, patrol: [[8, -20], [8, -9]] });
    L.enemy('guard', { x: -9, y: 0, z: -30, yaw: 1.5 });
    L.enemy('guard', { x: 3, y: 0, z: -30.5, yaw: 0 });
    L.enemy('hound', { x: -10, y: 0, z: -16 });
    L.enemy('hound', { x: 10, y: 0, z: -24 });
    L.enemy('drone', { x: -5, y: 0, z: -22 });
    L.enemy('drone', { x: 5, y: 0, z: -12 });

    for (let i = 0; i < 6; i++) {
      L.prop('statue', { x: 3.6, y: 0, z: -38 - i * 6, kind: 'automaton', h: 2.4, rotY: Math.PI / 2 });
      L.prop('statue', { x: 12.4, y: 0, z: -38 - i * 6, kind: 'automaton', h: 2.4, rotY: -Math.PI / 2 });
    }
    for (const z of [-40, -50, -60, -70]) L.prop('chandelier', { x: 8, y: 8, z, r: 1.1 });
    L.prop('rug', { x: 8, y: 0, z: -54, w: 4, d: 34 });
    for (const z of [-44, -56, -66]) for (const x of [3.2, 12.8]) L.prop('candle', { x, y: 0, z });
    L.prop('banner', { x: 2.03, y: 7, z: -54, rotY: Math.PI / 2, w: 1.6, h: 4 });
    L.prop('banner', { x: 13.97, y: 7, z: -54, rotY: -Math.PI / 2, w: 1.6, h: 4 });
    L.prop('bench', { x: 8, y: 0, z: -46 });
    L.note('n_ch4_1', { x: 8, y: 0.5, z: -46 });
    L.note('n_ch4_3', { x: 5.2, y: 0, z: -58 });
    L.npc({ id: 'erasm', x: 8, y: 0, z: -70, yaw: 0, name: 'Эразм', look: 'erasm', talk: () => 'd_ch4_erasm' });
    L.prop('lift_platform', { x: 8, y: 0, z: -72.4, w: 2.2, d: 2 });
    L.use({ x: 8, y: 1, z: -72.4, r: 2.5, prompt: () => (L.flag('ch4_gallery') ? 'Подняться к Сердцу' : null), sound: 'lift_start', onUse: (L2) => L2.endLevel() });
    L.enemy('guard', { x: 8, y: 0, z: -42, yaw: 0, patrol: [[8, -42], [8, -62]] });
    L.enemy('guard', { x: 5, y: 0, z: -52, yaw: 3 });
    L.enemy('guard', { x: 11, y: 0, z: -64, yaw: 2 });
    L.enemy('sentry', { x: 8, y: 0, z: -66.5, yaw: 0 });

    loot(L, [['ammo_rivets', 2, -1, 12], ['medkit', -2, 1.5], ['ammo_shells', -13, -14, 6], ['ammo_cells', 13, -28, 3], ['medkit', -13, -22], ['ammo_rivets', 6, -6, 12], ['ammo_coils', -6, -31, 6], ['cogs', 13, -18, 20], ['ammo_grenades', 4, -28], ['medkit', 4, -52], ['ammo_cells', 12, -60, 3], ['ammo_rivets', 4, -66, 12], ['cogs', 12, -70, 20], ['ammo_grenades', 5, -44]]);

    L.marker('ch4_enter', { x: 0, y: 1.5, z: -3.6 });
    L.marker('ch4_clock', { x: 10.4, y: 1.3, z: -32.6 });
    L.marker('ch4_gallery', { x: 8, y: 1.5, z: -70 });
    L.marker('ch4_lift', { x: 8, y: 1, z: -72.4 });
    L.marker('ch4_end', { x: 8, y: 1, z: -72.4 });

    L.onFlag('ch4_enter', () => L.music('tension'));
    L.onFlag('ch4_clock', () => { L.music('sorrow'); L.hint('Врата Времени открыты. Впереди — Галерея Вечных.'); });
    L.onFlag('ch4_gallery', () => L.hint('Ключ от Сердца у вас. Лифт — в конце галереи.'));
    L.poi('hatch', { x: 0, y: 0, z: 2, yaw: 0, pitch: 0 });
    L.poi('hall', { x: 0, y: 0, z: -5, yaw: 0, pitch: 0.15 });
    L.poi('gate', { x: 8, y: 0, z: -28, yaw: 0, pitch: 0.05 });
    L.poi('gallery', { x: 8, y: 0, z: -36, yaw: 0, pitch: 0 });
    L.poi('erasm', { x: 8, y: 0, z: -66, yaw: 0, pitch: 0 });
    L.poi('niche', { x: -12, y: 0, z: -35, yaw: 0, pitch: 0 });
  },
};
