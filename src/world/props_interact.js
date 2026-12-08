import * as THREE from 'three';
import { T, builder, canvasMaterial, SERIF } from './props_arch.js';

function leaf(b, g, mat, w, h, extra = []) {
  return g.merge([T(g, g.bevelBox(w, h, 0.07, 0.012), w / 2, h / 2, 0), ...extra]);
}

export const PROPS_INTERACT = {
  door_wood(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const w = o.w ?? 1.4;
    const h = o.h ?? 2.4;
    const piv = new THREE.Group();
    piv.position.set(-w / 2, 0, 0);
    piv.userData.dynamic = true;
    const straps = [];
    for (const y of [0.25, h * 0.5, h - 0.25]) straps.push(T(g, g.box(w - 0.04, 0.09, 0.085), w / 2, y, 0));
    piv.add(b.mesh('wood_panel', leaf(b, g, 'wood_panel', w, h, [T(g, g.box(w - 0.2, h - 0.3, 0.075), w / 2, h / 2, 0)])));
    piv.add(b.mesh('iron', g.merge(straps)));
    piv.add(b.mesh('brass', g.merge([T(g, g.cyl(0.03, 0.03, 0.14, 8), w - 0.14, h * 0.45, 0, Math.PI / 2), T(g, g.sphere(0.045, 8, 6), w - 0.14, h * 0.45, 0.09), T(g, g.sphere(0.045, 8, 6), w - 0.14, h * 0.45, -0.09)])));
    const grp = b.done();
    grp.add(piv);
    grp.userData.setState = (n, v) => {
      if (n === 'open') piv.rotation.y = v * 1.5;
    };
    return grp;
  },
  door_metal(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const w = o.w ?? 1.4;
    const h = o.h ?? 2.4;
    const piv = new THREE.Group();
    piv.position.set(-w / 2, 0, 0);
    piv.userData.dynamic = true;
    const riv = [];
    for (let i = 0; i < 9; i++) for (const y of [0.1, h - 0.1]) riv.push(T(g, g.sphere(0.02, 6, 5), 0.08 + (i * (w - 0.16)) / 8, y, 0.04));
    piv.add(b.mesh('steel_dark', leaf(b, g, 'steel_dark', w, h, [T(g, g.box(w - 0.16, 0.12, 0.08), w / 2, h * 0.5, 0), T(g, g.box(0.1, h - 0.1, 0.08), 0.05, h / 2, 0), T(g, g.box(0.1, h - 0.1, 0.08), w - 0.05, h / 2, 0)])));
    piv.add(b.mesh('brass', g.merge([...riv, T(g, g.cyl(0.035, 0.035, 0.16, 8), w - 0.16, h * 0.45, 0, Math.PI / 2), T(g, g.gear({ r: 0.14, teeth: 10, thick: 0.04, hole: 0.03 }), w * 0.5, h * 0.72, 0.045)])));
    piv.add(b.mesh('glass', T(g, g.box(w * 0.4, 0.2, 0.09), w / 2, h * 0.86, 0)));
    const grp = b.done();
    grp.add(piv);
    grp.userData.setState = (n, v) => {
      if (n === 'open') piv.rotation.y = v * 1.5;
    };
    return grp;
  },
  door_double(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const w = o.w ?? 2.8;
    const h = o.h ?? 2.6;
    const hw = w / 2;
    const pivs = [];
    for (const sx of [-1, 1]) {
      const piv = new THREE.Group();
      piv.position.set(sx * hw, 0, 0);
      piv.userData.dynamic = true;
      const dir = -sx;
      piv.add(b.mesh('wood_panel', g.merge([T(g, g.bevelBox(hw, h, 0.08, 0.012), (dir * hw) / 2, h / 2, 0), T(g, g.box(hw - 0.2, h - 0.3, 0.085), (dir * hw) / 2, h / 2, 0)])));
      piv.add(b.mesh('brass', g.merge([T(g, g.box(hw - 0.04, 0.1, 0.09), (dir * hw) / 2, 0.3, 0), T(g, g.box(hw - 0.04, 0.1, 0.09), (dir * hw) / 2, h - 0.3, 0), T(g, g.sphere(0.05, 8, 6), dir * (hw - 0.12), h * 0.45, 0.09), T(g, g.sphere(0.05, 8, 6), dir * (hw - 0.12), h * 0.45, -0.09)])));
      pivs.push([piv, sx]);
      grpAdd(b, piv);
    }
    const grp = b.done();
    grp.userData.setState = (n, v) => {
      if (n === 'open') for (const [p, sx] of pivs) p.rotation.y = sx * v * 1.45;
    };
    return grp;
  },
  door_iris(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const r = o.r ?? 1.3;
    b.add('brass_dark', T(g, g.ringGeo(r + 0.3, r - 0.05, 0.2, 36), 0, r, 0), T(g, g.cyl(0.16, 0.16, 0.22, 12), 0, r, 0, Math.PI / 2));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      b.add('brass', T(g, g.sphere(0.04, 6, 5), Math.cos(a) * (r + 0.15), r + Math.sin(a) * (r + 0.15), 0.11));
    }
    const petals = [];
    for (let i = 0; i < 8; i++) {
      const m = b.mesh(i % 2 ? 'steel_dark' : 'iron', g.merge([T(g, g.box(r * 0.62, r * 1.02, 0.06), 0, r * 0.5, 0), T(g, g.box(r * 0.5, 0.05, 0.075), 0, r * 0.9, 0)]));
      const holder = new THREE.Group();
      holder.position.set(0, r, (i % 2) * 0.012);
      holder.rotation.z = (i / 8) * Math.PI * 2;
      holder.userData.dynamic = true;
      m.userData.dynamic = true;
      holder.add(m);
      petals.push([holder, m]);
      grpAdd(b, holder);
    }
    const grp = b.done();
    grp.userData.setState = (n, v) => {
      if (n !== 'open') return;
      for (const [h, m] of petals) {
        m.scale.x = 1 - v * 0.92;
        m.position.x = v * r * 0.3;
        m.rotation.z = v * 0.5;
      }
    };
    return grp;
  },
  gate_bars(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const w = o.w ?? 3;
    const h = o.h ?? 2.8;
    const parts = [T(g, g.box(w, 0.1, 0.08), 0, 0.1, 0), T(g, g.box(w, 0.1, 0.08), 0, h - 0.1, 0), T(g, g.box(w, 0.06, 0.06), 0, h * 0.5, 0)];
    const n = Math.round(w / 0.2);
    for (let i = 0; i <= n; i++) parts.push(T(g, g.cyl(0.025, 0.025, h - 0.2, 6), -w / 2 + (w * i) / n, h / 2, 0), T(g, g.cone(0.04, 0.16, 6), -w / 2 + (w * i) / n, h + 0.06, 0));
    const gate = b.mesh('iron', g.merge(parts));
    const grp = b.done();
    grp.add(gate);
    grp.userData.setState = (n2, v) => {
      if (n2 === 'open') gate.position.y = v * (h - 0.25);
    };
    return grp;
  },
  lever_floor(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const h = o.h ?? 1.1;
    b.add('iron', T(g, g.bevelBox(0.34, 0.22, 0.5, 0.02), 0, 0.11, 0), T(g, g.box(0.06, 0.03, 0.4), 0, 0.235, 0));
    b.add('brass', T(g, g.box(0.4, 0.03, 0.56), 0, 0.015, 0));
    const arm = new THREE.Group();
    arm.position.set(0, 0.22, 0);
    arm.userData.dynamic = true;
    arm.add(b.mesh('steel', T(g, g.cyl(0.022, 0.028, h - 0.25, 8), 0, (h - 0.25) / 2, 0)));
    arm.add(b.mesh('fabric_red', T(g, g.sphere(0.06, 10, 8), 0, h - 0.22, 0)));
    const grp = b.done();
    grp.add(arm);
    arm.rotation.x = -0.55;
    grp.userData.setState = (n, v) => {
      if (n === 'on') arm.rotation.x = v > 0.5 ? 0.55 : -0.55;
    };
    return grp;
  },
  valve_wheel(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const r = o.r ?? 0.35;
    b.add('copper', g.segTube([0, 1.1, 0], [0, 1.1, 0.3], 0.1, 10), T(g, g.cyl(r * 0.3, r * 0.3, 0.1, 10), 0, 1.1, 0.26, Math.PI / 2));
    b.add('iron', T(g, g.box(0.3, 0.3, 0.04), 0, 1.1, 0.02));
    const parts = [g.torus(r, 0.028, 6, 24), g.cyl(r * 0.18, r * 0.18, 0.06, 10)];
    for (let i = 0; i < 6; i++) parts.push(T(g, g.box(r * 2, 0.03, 0.025), 0, 0, 0, 0, 0, (i / 6) * Math.PI));
    const wheel = b.mesh('brass', g.merge(parts));
    wheel.position.set(0, 1.1, 0.34);
    const grp = b.done();
    grp.add(wheel);
    grp.userData.setState = (n, v) => {
      if (n === 'turn') wheel.rotation.z = v * 5;
    };
    return grp;
  },
  keypad(P) {
    const b = builder(P);
    const g = b.g;
    b.add('brass', T(g, g.bevelBox(0.32, 0.44, 0.08, 0.015), 0, 1.2, 0.04));
    const keys = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) keys.push(T(g, g.bevelBox(0.06, 0.06, 0.03, 0.008), -0.08 + c * 0.08, 1.3 - r * 0.08, 0.09));
    b.add('steel_dark', g.merge(keys));
    const ind = b.mesh('glow_red', T(g, g.sphere(0.025, 8, 6), 0, 0, 0));
    ind.position.set(0.11, 1.38, 0.09);
    const grp = b.done();
    grp.add(ind);
    grp.userData.setState = (n, v) => {
      if (n === 'locked') ind.material = P.mats.get(v ? 'glow_red' : 'glow_green');
    };
    return grp;
  },
  terminal(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const w = o.w ?? 0.9;
    const scr = canvasMaterial('terminal-screen', 256, 192, (c, W, H) => {
      c.fillStyle = '#120a02';
      c.fillRect(0, 0, W, H);
      c.fillStyle = '#ffb347';
      c.font = `bold 20px ${SERIF}`;
      c.fillText('ГИЛЬДИЯ ЧАСОВЩИКОВ', 12, 30);
      c.font = `16px ${SERIF}`;
      c.fillText('ТЕРМИНАЛ УПРАВЛЕНИЯ', 12, 56);
      c.fillText('> ГОТОВ К РАБОТЕ', 12, 96);
      c.fillText('> ВВЕДИТЕ КОД', 12, 124);
      c.fillText('> _', 12, 152);
      c.fillStyle = 'rgba(255,179,71,.12)';
      for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 1);
    }, { emissive: 0xffb347, emissiveIntensity: 1.3, roughness: 0.3 });
    b.add('iron', T(g, g.bevelBox(w * 0.6, 0.9, 0.5, 0.03), 0, 0.45, 0), T(g, g.bevelBox(w, 0.12, 0.6, 0.02), 0, 0.96, 0.05));
    b.add('brass', T(g, g.bevelBox(w, 0.6, 0.3, 0.03), 0, 1.32, -0.12, -0.2));
    b.add(scr, T(g, g.quad(w - 0.16, 0.44), 0, 1.32, 0.04, -0.2));
    const keys = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) keys.push(T(g, g.bevelBox(0.06, 0.02, 0.05, 0.005), -w / 2 + 0.13 + c * 0.092, 1.03, 0.05 + r * 0.08));
    b.add('steel_dark', g.merge(keys));
    b.add('glow_amber', T(g, g.sphere(0.02, 6, 5), w / 2 - 0.06, 1.08, 0.3));
    b.light(0, 1.35, 0.6, 0xffa030, 10, 5, 0.04);
    b.col(-w / 2, 0, -0.3, w / 2, 1.6, 0.35, 'metal');
    return b.done();
  },
  workbench_upgrade(P) {
    const b = builder(P);
    const g = b.g;
    b.add('wood_rough', T(g, g.bevelBox(2.2, 0.1, 0.8, 0.012), 0, 0.85, 0));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add('wood_dark', T(g, g.bevelBox(0.1, 0.8, 0.1, 0.01), sx * 1.0, 0.4, sz * 0.3));
    b.add('wood_dark', T(g, g.box(2.0, 0.04, 0.6), 0, 0.25, 0), T(g, g.box(2.2, 0.7, 0.04), 0, 1.25, -0.38));
    const tools = [T(g, g.box(0.3, 0.04, 0.06), -0.6, 1.3, -0.35), T(g, g.box(0.04, 0.3, 0.05), -0.2, 1.3, -0.35), T(g, g.box(0.25, 0.05, 0.05), 0.2, 1.35, -0.35), T(g, g.gear({ r: 0.12, teeth: 10, thick: 0.03, hole: 0.03 }), 0.7, 1.3, -0.35)];
    b.add('iron', g.merge(tools));
    b.add('brass', T(g, g.cyl(0.03, 0.05, 0.5, 8), -0.85, 1.15, 0.15), T(g, g.cyl(0.14, 0.1, 0.06, 12), -0.85, 1.42, 0.15), T(g, g.gear({ r: 0.2, teeth: 12, thick: 0.05, hole: 0.04 }), 0.2, 0.93, 0.1, Math.PI / 2), T(g, g.bevelBox(0.2, 0.16, 0.24, 0.01), 0.8, 0.98, 0.2));
    b.add('glow_aether', T(g, g.sphere(0.1, 12, 10), -0.85, 1.56, 0.15));
    b.light(-0.85, 1.6, 0.3, 0x5fe8ff, 22, 8, 0.06);
    b.col(-1.1, 0, -0.4, 1.1, 0.9, 0.4);
    return b.done();
  },
  chest(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const w = o.w ?? 0.9;
    const d = 0.55;
    b.add('wood_dark', T(g, g.bevelBox(w, 0.4, d, 0.015), 0, 0.2, 0));
    const bands = [];
    for (const x of [-w / 2 + 0.08, 0, w / 2 - 0.08]) bands.push(T(g, g.box(0.06, 0.42, d + 0.02), x, 0.2, 0));
    bands.push(T(g, g.box(w + 0.02, 0.05, d + 0.02), 0, 0.02, 0));
    b.add('brass', g.merge(bands));
    const lid = new THREE.Group();
    lid.position.set(0, 0.4, -d / 2);
    lid.userData.dynamic = true;
    const lg = [T(g, g.cyl(d / 2, d / 2, w, 14, 1, false), 0, 0, d / 2, 0, 0, Math.PI / 2)];
    lid.add(b.mesh('wood_dark', g.merge(lg)));
    const lb = [];
    for (const x of [-w / 2 + 0.08, 0, w / 2 - 0.08]) lb.push(T(g, g.torus(d / 2 + 0.01, 0.025, 5, 14, 1, Math.PI), x, 0, d / 2, 0, Math.PI / 2, 0));
    lb.push(T(g, g.bevelBox(0.12, 0.14, 0.04, 0.01), 0, -0.02, d + 0.01));
    lid.add(b.mesh('brass', g.merge(lb)));
    const grp = b.done();
    grp.add(lid);
    grp.userData.setState = (n, v) => {
      if (n === 'open') lid.rotation.x = -v * 1.25;
    };
    b.col(-w / 2, 0, -d / 2, w / 2, 0.6, d / 2);
    return grp;
  },
  corpse_automaton(P) {
    const b = builder(P);
    const g = b.g;
    b.add('brass', T(g, g.bevelBox(0.5, 0.28, 0.7, 0.05), 0.1, 0.16, 0, 0.1, 0.4, 0.2), T(g, g.sphere(0.16, 12, 10), -0.45, 0.15, 0.3), T(g, g.cyl(0.06, 0.07, 0.6, 8), 0.5, 0.07, -0.3, Math.PI / 2, 0.7, 0), T(g, g.cyl(0.06, 0.07, 0.5, 8), -0.1, 0.07, 0.6, Math.PI / 2, -0.5, 0));
    b.add('brass_dark', T(g, g.gear({ r: 0.2, teeth: 12, thick: 0.05, hole: 0.04 }), 0.6, 0.03, 0.4, Math.PI / 2), T(g, g.bevelBox(0.4, 0.03, 0.3, 0.005), -0.5, 0.02, -0.4, 0, 0.5, 0));
    b.add('iron', T(g, g.cyl(0.05, 0.05, 0.5, 8), 0.2, 0.05, -0.6, Math.PI / 2, 0.2, 0), T(g, g.box(0.3, 0.03, 0.05), -0.3, 0.02, 0.1, 0, 1, 0));
    return b.done();
  },
  pickup_ammo(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const k = o.kind || 'rivets';
    if (k === 'shells') {
      for (let i = 0; i < 4; i++) b.add('copper', T(g, g.cyl(0.035, 0.035, 0.14, 10), -0.09 + i * 0.06, 0, (i % 2) * 0.05), T(g, g.cyl(0.037, 0.037, 0.03, 10), -0.09 + i * 0.06, 0.07, (i % 2) * 0.05));
    } else if (k === 'coils') {
      for (let i = 0; i < 3; i++) b.add('copper', T(g, g.torus(0.09, 0.02, 6, 16), 0, -0.04 + i * 0.04, 0, Math.PI / 2));
      b.add('glow_aether', T(g, g.sphere(0.045, 8, 6), 0, 0, 0));
      b.light(0, 0.1, 0, 0x5fe8ff, 6, 3, 0);
    } else if (k === 'cells') {
      for (let i = 0; i < 3; i++) {
        b.add('glass', T(g, g.cyl(0.035, 0.035, 0.18, 10), -0.09 + i * 0.09, 0, 0), T(g, g.cyl(0.037, 0.037, 0.03, 10), -0.09 + i * 0.09, 0.1, 0), T(g, g.cyl(0.037, 0.037, 0.03, 10), -0.09 + i * 0.09, -0.1, 0));
        b.add('glow_aether', T(g, g.cyl(0.022, 0.022, 0.14, 8), -0.09 + i * 0.09, 0, 0));
      }
      b.light(0, 0, 0, 0x5fe8ff, 6, 3, 0);
    } else if (k === 'grenades') {
      b.add('iron', T(g, g.sphere(0.11, 12, 10), 0, 0, 0), T(g, g.cyl(0.025, 0.03, 0.06, 8), 0, 0.13, 0));
      b.add('brass', T(g, g.torus(0.112, 0.012, 5, 16), 0, 0, 0, Math.PI / 2));
      b.add('glow_ember', T(g, g.sphere(0.02, 6, 5), 0, 0.17, 0));
    } else {
      b.add('iron_rusty', T(g, g.bevelBox(0.24, 0.12, 0.15, 0.01), 0, 0, 0));
      b.add('brass', T(g, g.box(0.25, 0.03, 0.16), 0, 0, 0));
      for (let i = 0; i < 6; i++) b.add('steel', T(g, g.cyl(0.012, 0.012, 0.05, 6), -0.08 + (i % 3) * 0.08, 0.08, -0.03 + Math.floor(i / 3) * 0.06));
    }
    return b.done();
  },
  pickup_health(P) {
    const b = builder(P);
    const g = b.g;
    b.add('white', T(g, g.bevelBox(0.28, 0.17, 0.19, 0.02), 0, 0, 0));
    b.add('fabric_red', T(g, g.box(0.14, 0.045, 0.195), 0, 0, 0), T(g, g.box(0.045, 0.14, 0.195), 0, 0, 0));
    b.add('brass', T(g, g.box(0.1, 0.02, 0.03), 0, 0.1, 0), T(g, g.box(0.02, 0.04, 0.03), -0.05, 0.085, 0), T(g, g.box(0.02, 0.04, 0.03), 0.05, 0.085, 0));
    return b.done();
  },
  pickup_cog(P) {
    const b = builder(P);
    b.add('brass_polished', T(b.g, b.g.gear({ r: 0.13, teeth: 10, thick: 0.04, hole: 0.03, spokes: 0 }), 0, 0, 0, 1.2, 0, 0));
    return b.done();
  },
  pickup_key(P) {
    const b = builder(P);
    const g = b.g;
    b.add('brass_polished', g.merge([T(g, g.torus(0.055, 0.014, 6, 14), -0.08, 0, 0), T(g, g.box(0.18, 0.022, 0.022), 0.04, 0, 0), T(g, g.box(0.022, 0.05, 0.022), 0.1, -0.03, 0), T(g, g.box(0.022, 0.04, 0.022), 0.065, -0.025, 0)]));
    return b.done();
  },
  pickup_note(P) {
    const b = builder(P);
    const g = b.g;
    b.add('parchment', T(g, g.box(0.2, 0.008, 0.28), 0, 0, 0, 0.5, 0, 0.1));
    b.add('fabric_red', T(g, g.cyl(0.025, 0.025, 0.012, 10), 0.05, 0.03, 0.08, 0.5, 0, 0.1));
    b.add('black', T(g, g.box(0.12, 0.002, 0.012), -0.01, 0.022, -0.04, 0.5, 0, 0.1), T(g, g.box(0.12, 0.002, 0.012), -0.01, 0.012, 0.0, 0.5, 0, 0.1));
    return b.done();
  },
  pickup_item(P) {
    const b = builder(P);
    const g = b.g;
    b.add('leather', T(g, g.bevelBox(0.3, 0.22, 0.14, 0.03), 0, 0, 0));
    b.add('canvas', T(g, g.box(0.31, 0.05, 0.15), 0, 0.03, 0), T(g, g.torus(0.1, 0.012, 5, 14, 1, Math.PI), 0, 0.11, 0));
    b.add('brass', T(g, g.bevelBox(0.05, 0.05, 0.02, 0.005), 0, 0.03, 0.075));
    return b.done();
  },
  pickup_gear_seraph(P) {
    const b = builder(P);
    const g = b.g;
    b.add('gold', T(g, g.gear({ r: 0.2, teeth: 14, thick: 0.045, hole: 0.07, spokes: 6 }), 0, 0, 0), T(g, g.torus(0.235, 0.012, 6, 28), 0, 0, 0));
    b.add('glow_gold', T(g, g.sphere(0.06, 12, 10), 0, 0, 0));
    b.light(0, 0, 0, 0xffd76a, 14, 6, 0.05);
    return b.done();
  },
  pickup_flower(P) {
    const b = builder(P);
    const g = b.g;
    b.add('brass', T(g, g.cyl(0.006, 0.008, 0.2, 5), 0, -0.02, 0, 0, 0, 0.3));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      b.add('gold', T(g, g.sphere(0.03, 6, 5), 0.06 + Math.cos(a) * 0.04, 0.08 + Math.sin(a) * 0.04, 0, 0, 0, 0, [1, 0.45, 1]));
    }
    b.add('glow_amber', T(g, g.sphere(0.022, 8, 6), 0.06, 0.08, 0));
    return b.done();
  },
  pickup_watch_spring(P) {
    const b = builder(P);
    const g = b.g;
    for (let i = 0; i < 4; i++) b.add('steel', T(g, g.torus(0.03 + i * 0.022, 0.006, 5, 20), 0, 0, 0, Math.PI / 2));
    b.add('glow_aether', T(g, g.sphere(0.02, 8, 6), 0, 0, 0));
    b.light(0, 0, 0, 0x5fe8ff, 8, 3, 0);
    return b.done();
  },
  pickup_music_box(P) {
    const b = builder(P);
    const g = b.g;
    b.add('wood_panel', T(g, g.bevelBox(0.26, 0.1, 0.18, 0.012), 0, 0, 0), T(g, g.box(0.26, 0.012, 0.18), 0, 0.12, -0.11, -1.1));
    b.add('brass', T(g, g.cyl(0.024, 0.024, 0.14, 10), 0, 0.07, 0, 0, 0, Math.PI / 2), T(g, g.box(0.02, 0.06, 0.02), 0.15, 0, 0), T(g, g.box(0.05, 0.02, 0.02), 0.17, 0.03, 0));
    return b.done();
  },
  pickup_bomb(P) {
    const b = builder(P);
    const g = b.g;
    b.add('iron', T(g, g.sphere(0.16, 14, 12), 0, 0, 0), T(g, g.cyl(0.03, 0.035, 0.08, 8), 0, 0.18, 0));
    b.add('brass', T(g, g.torus(0.162, 0.014, 5, 20), 0, 0, 0, Math.PI / 2), T(g, g.torus(0.162, 0.014, 5, 20), 0, 0, 0));
    b.add('glow_red', T(g, g.sphere(0.03, 8, 6), 0, 0.24, 0));
    b.light(0, 0.2, 0, 0xff2a1a, 8, 4, 0.3);
    return b.done();
  },
  debris_gear(P) {
    const b = builder(P);
    b.add('iron_rusty', b.g.gear({ r: 0.25, teeth: 12, thick: 0.05, hole: 0.05 }));
    return b.done();
  },
  debris_plate(P) {
    const b = builder(P);
    b.add('brass_dark', T(b.g, b.g.bevelBox(0.4, 0.03, 0.3, 0.005), 0, 0, 0, 0.1, 0, 0.15));
    return b.done();
  },
  debris_pipe(P) {
    const b = builder(P);
    b.add('copper', b.g.segTube([-0.25, 0, 0], [0.25, 0, 0], 0.05, 8));
    return b.done();
  },
};

function grpAdd(b, obj) {
  (b.ud._dyn || (b.ud._dyn = [])).push(obj);
}
