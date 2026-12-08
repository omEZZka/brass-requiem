const T = (f, d, v = 0.3, w = 'sine', f2 = 0) => ['tone', { f, f2: f2 || f, d, v, w }];
const N = (type, f, d, v = 0.3, f2 = 0, q = 1, a = 0.005) => ['noise', { type, f, f2: f2 || f, d, v, q, a }];
const M = (f, ratio, idx, d, v = 0.3) => ['fm', { f, ratio, idx, d, v }];
const P = (...parts) => parts.flat();

export const RECIPES = {
  ui_click: [T(880, 0.05, 0.25, 'square', 620)], ui_hover: [T(1300, 0.02, 0.08)], ui_open: [T(440, 0.12, 0.2, 'triangle', 660)], ui_close: [T(660, 0.12, 0.2, 'triangle', 440)],
  ui_toast: [T(990, 0.08, 0.15, 'triangle'), ['tone', { f: 1320, f2: 1320, d: 0.12, v: 0.12, w: 'triangle' }, 0.07]],
  ui_objective: [M(587, 2, 300, 0.9, 0.25), ['fm', { f: 880, ratio: 2, idx: 200, d: 1.1, v: 0.2 }, 0.18], ['fm', { f: 1175, ratio: 2, idx: 200, d: 1.3, v: 0.15 }, 0.36]],
  ui_error: [T(180, 0.2, 0.3, 'sawtooth', 120)], ui_key: [T(1500, 0.03, 0.15, 'square')], ui_page: [N('highpass', 3000, 0.08, 0.12, 6000)],
  step_stone: [N('lowpass', 500, 0.09, 0.5, 200)], step_metal: [N('bandpass', 1800, 0.07, 0.3, 1200, 4), M(420, 2.7, 400, 0.12, 0.12)], step_wood: [N('bandpass', 320, 0.1, 0.5, 180, 2)], step_dirt: [N('lowpass', 300, 0.1, 0.35, 150)],
  jump: [N('bandpass', 500, 0.12, 0.15, 900)], land: [N('lowpass', 260, 0.16, 0.5, 90)], hurt: [T(160, 0.22, 0.4, 'sawtooth', 70), N('lowpass', 900, 0.12, 0.3)], death: [T(220, 1.4, 0.4, 'sawtooth', 40), N('lowpass', 600, 1.2, 0.3, 80)],
  heartbeat: [T(55, 0.12, 0.6, 'sine', 40), ['tone', { f: 50, f2: 38, d: 0.14, v: 0.5, w: 'sine' }, 0.18]],
  pickup_ammo: [M(1400, 1.5, 300, 0.12, 0.2), N('highpass', 4000, 0.05, 0.1)], pickup_item: [M(880, 2, 250, 0.3, 0.2)], pickup_cog: [M(2100, 1.4, 500, 0.18, 0.18), ['fm', { f: 2600, ratio: 1.4, idx: 500, d: 0.2, v: 0.14 }, 0.06]], pickup_note: [N('highpass', 2500, 0.25, 0.14, 5000)],
  pickup_key: [M(1760, 2.5, 400, 0.4, 0.2), ['fm', { f: 2640, ratio: 2.5, idx: 300, d: 0.5, v: 0.15 }, 0.1]], pickup_health: [T(520, 0.15, 0.2, 'triangle', 780), ['tone', { f: 780, f2: 1040, d: 0.25, v: 0.2, w: 'triangle' }, 0.12]],
  pickup_gear: [M(660, 3, 600, 1.6, 0.25), ['fm', { f: 990, ratio: 3, idx: 500, d: 1.6, v: 0.2 }, 0.15], ['fm', { f: 1320, ratio: 3, idx: 500, d: 1.9, v: 0.18 }, 0.3], ['fm', { f: 1980, ratio: 2, idx: 400, d: 2.2, v: 0.12 }, 0.5]],
  wrench_swing: [N('bandpass', 700, 0.2, 0.3, 2200, 2)], wrench_hit: [M(300, 1.7, 900, 0.25, 0.4), N('lowpass', 1200, 0.1, 0.4)], rivet_fire: [N('highpass', 1500, 0.06, 0.5, 3000), M(900, 1.4, 1500, 0.12, 0.3), N('lowpass', 300, 0.1, 0.4, 100)],
  shotgun_fire: [N('lowpass', 1800, 0.35, 0.9, 150), N('bandpass', 2500, 0.15, 0.4, 800, 0.7), T(90, 0.3, 0.6, 'sine', 40)], shotgun_pump: [N('bandpass', 1200, 0.08, 0.3, 1800, 3), ['noise', { type: 'bandpass', f: 900, f2: 1400, d: 0.08, v: 0.3, q: 3, a: 0.005 }, 0.12]],
  tesla_fire: [N('highpass', 3000, 0.3, 0.4, 8000), T(110, 0.3, 0.3, 'sawtooth', 60), M(2400, 0.5, 2000, 0.25, 0.15)], aether_charge: [T(200, 0.9, 0.25, 'sawtooth', 1400), N('bandpass', 800, 0.9, 0.2, 5000, 3, 0.3)],
  aether_fire: [T(1400, 0.5, 0.4, 'sawtooth', 120), N('bandpass', 3000, 0.4, 0.4, 400, 1), M(1800, 0.5, 1500, 0.5, 0.2)], grenade_throw: [N('bandpass', 500, 0.2, 0.25, 1500, 2)], grenade_bounce: [M(500, 1.5, 600, 0.1, 0.3)],
  explosion: [N('lowpass', 900, 0.9, 1, 60, 0.7), T(70, 0.7, 0.9, 'sine', 28), N('bandpass', 2500, 0.2, 0.4, 600, 0.5)], explosion_big: [N('lowpass', 700, 1.6, 1, 40, 0.7), T(55, 1.3, 1, 'sine', 22), N('bandpass', 1800, 0.4, 0.5, 300, 0.5), ['noise', { type: 'lowpass', f: 400, f2: 60, d: 1.4, v: 0.6, q: 0.7, a: 0.05 }, 0.3]],
  reload_start: [M(700, 1.3, 800, 0.08, 0.25), N('bandpass', 2000, 0.06, 0.2, 1200, 4)], reload_end: [M(1100, 1.3, 900, 0.1, 0.3), N('highpass', 3000, 0.05, 0.25)], empty_click: [M(2000, 1.2, 600, 0.04, 0.25)], weapon_switch: [N('bandpass', 1500, 0.08, 0.25, 700, 3), M(500, 1.5, 500, 0.06, 0.15)],
  ricochet: [T(2400, 0.25, 0.2, 'sine', 600), N('highpass', 3000, 0.04, 0.2)], impact_metal: [M(1200, 1.5, 1200, 0.15, 0.3), N('highpass', 2500, 0.05, 0.25)], impact_stone: [N('lowpass', 1400, 0.1, 0.4, 400)], impact_wood: [N('bandpass', 500, 0.1, 0.4, 250, 2)], impact_automaton: [M(700, 1.4, 1500, 0.18, 0.35), N('bandpass', 2500, 0.06, 0.3, 1500, 2)],
  door_open: [N('bandpass', 300, 0.5, 0.3, 700, 2, 0.05), M(180, 2.1, 300, 0.3, 0.15)], door_close: [N('bandpass', 600, 0.3, 0.35, 200, 2, 0.02), M(140, 2.1, 400, 0.15, 0.25)], door_locked: [M(300, 1.5, 800, 0.08, 0.3), ['fm', { f: 250, ratio: 1.5, idx: 800, d: 0.1, v: 0.3 }, 0.12]], door_unlock: [M(900, 1.5, 800, 0.1, 0.3), ['fm', { f: 1300, ratio: 1.5, idx: 600, d: 0.14, v: 0.25 }, 0.1]],
  gate_open: [N('bandpass', 400, 1.2, 0.3, 900, 3, 0.1), M(220, 2.7, 500, 0.5, 0.15)], iris_open: [N('bandpass', 800, 0.9, 0.3, 2500, 4, 0.05), M(500, 2.7, 600, 0.6, 0.15)], lever: [M(260, 1.5, 900, 0.12, 0.4), N('bandpass', 900, 0.1, 0.3, 400, 2)], valve: [N('bandpass', 1200, 0.5, 0.25, 2400, 5, 0.05), M(700, 2, 300, 0.2, 0.12)],
  steam_burst: [N('highpass', 1500, 0.9, 0.5, 5000, 0.7, 0.02)], steam_hiss: [N('highpass', 4000, 0.6, 0.25, 7000, 0.7, 0.05)], lift_start: [T(60, 1.2, 0.4, 'sawtooth', 110), N('bandpass', 500, 1.2, 0.2, 900, 2, 0.2)], lift_stop: [M(200, 1.5, 600, 0.3, 0.3), T(110, 0.3, 0.3, 'sine', 60)],
  keypad_ok: [M(1320, 2, 300, 0.3, 0.25), ['fm', { f: 1760, ratio: 2, idx: 300, d: 0.4, v: 0.2 }, 0.1]], keypad_err: [T(150, 0.35, 0.35, 'square', 110)], chest_open: [N('bandpass', 500, 0.3, 0.25, 1200, 2), M(600, 1.5, 500, 0.2, 0.2)], terminal_on: [T(300, 0.2, 0.15, 'square', 900), M(1800, 2, 200, 0.3, 0.1)],
  alarm: [T(520, 0.4, 0.3, 'square', 780), ['tone', { f: 520, f2: 780, d: 0.4, v: 0.3, w: 'square' }, 0.45], ['tone', { f: 520, f2: 780, d: 0.4, v: 0.3, w: 'square' }, 0.9]], thunder: [N('lowpass', 300, 2.5, 0.9, 50, 0.7, 0.1), N('bandpass', 1500, 0.4, 0.3, 300, 0.5)],
  clock_chime: [M(440, 3.5, 400, 2.5, 0.3), ['fm', { f: 660, ratio: 3.5, idx: 300, d: 2.2, v: 0.2 }, 0.0]], bell_toll: [M(220, 3.5, 600, 3, 0.4)], gear_grind: [N('bandpass', 400, 0.6, 0.3, 200, 6, 0.05), M(120, 2.3, 800, 0.5, 0.15)], voice_blip: [T(300, 0.05, 0.12, 'triangle', 260)],
  guard_alert: [M(500, 1.4, 1500, 0.35, 0.3), N('bandpass', 1500, 0.2, 0.2, 2500, 3)], guard_attack: [N('bandpass', 900, 0.18, 0.35, 300, 2), M(260, 1.4, 900, 0.15, 0.2)], guard_hit: [M(800, 1.4, 1500, 0.12, 0.3)], guard_death: [M(400, 1.4, 2000, 0.6, 0.35), N('lowpass', 1500, 0.6, 0.5, 100), T(300, 0.6, 0.3, 'sawtooth', 40)],
  drone_shot: [T(1800, 0.12, 0.25, 'square', 500), N('highpass', 3000, 0.05, 0.2)], drone_death: [T(900, 0.5, 0.3, 'sawtooth', 80), N('bandpass', 2000, 0.4, 0.3, 400, 1)], hound_growl: [T(90, 0.5, 0.4, 'sawtooth', 60), N('bandpass', 400, 0.5, 0.3, 250, 3, 0.05)], hound_bite: [N('bandpass', 1500, 0.08, 0.4, 600, 2), M(700, 1.4, 1200, 0.08, 0.2)],
  hound_death: [T(300, 0.5, 0.3, 'sawtooth', 50), M(600, 1.4, 1500, 0.3, 0.2)], heavy_step: [N('lowpass', 200, 0.25, 0.9, 60), M(90, 1.5, 600, 0.2, 0.3)], heavy_cannon: [N('lowpass', 1200, 0.5, 0.9, 100), T(80, 0.4, 0.7, 'sine', 30), N('highpass', 2000, 0.3, 0.3, 800, 0.7, 0.02)], heavy_slam: [N('lowpass', 400, 0.6, 1, 50), M(70, 1.5, 900, 0.5, 0.5)],
  heavy_death: [N('lowpass', 800, 1.5, 0.9, 60), T(60, 1.2, 0.7, 'sawtooth', 25), M(200, 1.4, 2000, 0.8, 0.3)], sentry_shot: [T(2200, 0.06, 0.2, 'square', 900), N('highpass', 4000, 0.03, 0.2)], boss_voice: [T(110, 1.2, 0.4, 'sawtooth', 80), T(113, 1.2, 0.3, 'sawtooth', 82), M(220, 1.5, 800, 1, 0.2)],
  boss_beam: [T(1800, 0.8, 0.4, 'sawtooth', 100), N('bandpass', 4000, 0.8, 0.4, 500, 1), M(900, 0.5, 2000, 0.8, 0.25)], boss_teleport: [N('highpass', 2000, 0.3, 0.3, 8000, 0.7), T(200, 0.3, 0.3, 'sine', 1600)], boss_death: [T(200, 2.2, 0.5, 'sawtooth', 30), N('lowpass', 1000, 2.2, 0.6, 60), M(300, 1.4, 2000, 1.5, 0.3), ['fm', { f: 150, ratio: 1.4, idx: 1500, d: 1.8, v: 0.3 }, 0.6]], automaton_break: [M(500, 1.4, 2000, 0.4, 0.35), N('bandpass', 2000, 0.4, 0.4, 500, 1), T(200, 0.4, 0.3, 'sawtooth', 50)],
};

export const LOOPS = {
  amb_steam: { noise: { type: 'highpass', f: 2500, q: 0.5, v: 0.05, lfo: 0.3, depth: 1200 } },
  amb_wind: { noise: { type: 'bandpass', f: 500, q: 1.5, v: 0.09, lfo: 0.13, depth: 300 } },
  amb_machinery: { noise: { type: 'lowpass', f: 180, q: 2, v: 0.2, lfo: 1.4, depth: 60 }, tone: { f: 48, w: 'sawtooth', v: 0.05 } },
  amb_drip: { noise: { type: 'bandpass', f: 1400, q: 6, v: 0.02, lfo: 0.5, depth: 900 } },
  amb_market: { noise: { type: 'bandpass', f: 700, q: 0.8, v: 0.07, lfo: 0.2, depth: 250 }, tone: { f: 110, w: 'triangle', v: 0.015 } },
  amb_garden: { noise: { type: 'bandpass', f: 3000, q: 2, v: 0.03, lfo: 0.4, depth: 1500 }, tone: { f: 660, w: 'sine', v: 0.006 } },
  amb_tower: { noise: { type: 'lowpass', f: 120, q: 1, v: 0.2, lfo: 0.1, depth: 40 }, tone: { f: 36, w: 'sine', v: 0.1 } },
  amb_heart: { tone: { f: 42, w: 'sine', v: 0.22, lfo: 1.1, depth: 6 }, noise: { type: 'lowpass', f: 90, q: 1, v: 0.15 } },
  amb_fire: { noise: { type: 'bandpass', f: 900, q: 0.7, v: 0.07, lfo: 3, depth: 500 } },
  loop_engine: { noise: { type: 'bandpass', f: 260, q: 3, v: 0.18, lfo: 4, depth: 120 }, tone: { f: 55, w: 'square', v: 0.05, lfo: 4, depth: 8 } },
  loop_generator: { tone: { f: 110, w: 'sawtooth', v: 0.06, lfo: 7, depth: 20 }, noise: { type: 'highpass', f: 5000, q: 1, v: 0.03 } },
  loop_steam: { noise: { type: 'highpass', f: 3500, q: 0.7, v: 0.08, lfo: 0.6, depth: 1500 } },
  loop_drone: { tone: { f: 180, w: 'sawtooth', v: 0.1, lfo: 12, depth: 30 } },
  loop_clock_tick: { noise: { type: 'bandpass', f: 2200, q: 8, v: 0.1, lfo: 2, depth: 2000 } },
  loop_conveyor: { noise: { type: 'bandpass', f: 500, q: 2, v: 0.12, lfo: 2.5, depth: 200 } },
  loop_fan: { noise: { type: 'lowpass', f: 400, q: 1, v: 0.12, lfo: 6, depth: 200 } },
};

for (const k of Object.keys(RECIPES)) {
  let dur = 0;
  for (const p of RECIPES[k]) dur = Math.max(dur, (p[2] || 0) + (p[1].d || 0.1));
  RECIPES[k].dur = dur;
}
void P;
