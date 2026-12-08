export default {
  id: 'testlevel',
  name: 'Тест',
  chapter: 'prologue',
  env: { preset: 'sunset_amber', fogDensity: 0.012 },
  music: 'explore',
  build(L) {
    const hall = L.room({ x: 0, z: 0, w: 10, d: 8, h: 4, floor: 'wood_planks', wall: 'brick_red', ceil: 'wood_dark', beams: true, doors: [{ side: 'n', at: 0 }, { side: 'e', at: 1 }], windows: [{ side: 's', at: -2 }, { side: 's', at: 2 }], name: 'hall' });
    L.room({ x: 0, z: -8.3, w: 6, d: 8, h: 3.5, floor: 'stone_blocks', wall: 'stone_blocks', ceil: 'stone_dark', omit: ['s'], name: 'back' });
    L.door({ id: 'd1', at: hall.doors.n[0], model: 'door_wood' });
    L.prop('crate', { x: -3, y: 0, z: 2 });
    L.prop('table', { x: 2, y: 0, z: 1 });
    L.prop('lamp_hanging', { x: 0, y: 4, z: 0 });
    L.prop('lamp_wall', { x: -4.85, y: 2.2, z: 0, rotY: Math.PI / 2 });
    L.pickup('ammo_rivets', { x: 1, y: 0, z: -2, n: 12 });
    L.pickup('medkit', { x: 2, y: 0, z: -2 });
    L.lever({ id: 'lv1', x: -2, y: 0, z: -6, onUse: (L2) => L2.toast('Рычаг!') });
    L.spawn({ x: 0, y: 0, z: 2, yaw: 0 });
    L.poi('hall', { x: 0, y: 0, z: 3, yaw: 0, pitch: 0 });
    L.poi('back', { x: 0, y: 0, z: -5, yaw: 0, pitch: 0 });
    L.trigger({ id: 't1', min: [-2, 0, -7], max: [2, 3, -4], onEnter: (L2) => L2.toast('Триггер') });
  },
};
