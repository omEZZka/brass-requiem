export const lamp = (L, x, y, z, i = 34, d = 11, color = 0xffc878) => L.light({ x, y, z, color, intensity: i, distance: d, flicker: 0.1 });

export function wallLamps(L, pts, y = 2.4) {
  for (const [x, z, ry] of pts) L.prop('lamp_wall', { x, y, z, rotY: ry });
}

export function pipesCeil(L, x0, x1, z, y, r = 0.11) {
  L.prop('pipe_run', { points: [[x0, y, z], [x1, y, z]], r, mat: 'copper' });
  L.prop('pipe_run', { points: [[x0, y - 0.32, z + 0.3], [x1, y - 0.32, z + 0.3]], r: r * 0.75, mat: 'brass_dark' });
}

export function clutter(L, rng, x0, z0, x1, z1, n, names = ['crate', 'barrel', 'crate_stack']) {
  for (let i = 0; i < n; i++) {
    const x = x0 + rng.next() * (x1 - x0);
    const z = z0 + rng.next() * (z1 - z0);
    const name = names[Math.floor(rng.next() * names.length)];
    L.prop(name, { x, y: 0, z, rotY: Math.floor(rng.next() * 4) * (Math.PI / 2) });
  }
}

export function loot(L, list) {
  for (const [item, x, z, n, y] of list) L.pickup(item, { x, y: y || 0, z, n: n || 1 });
}

export function arenaBox(x0, z0, x1, z1, y = 0, h = 6) {
  return { min: [x0, y, z0], max: [x1, y + h, z1] };
}
