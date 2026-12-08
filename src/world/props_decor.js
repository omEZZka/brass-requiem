import { T, builder, canvasMaterial, SERIF } from './props_arch.js';

function art(type, kind) {
  const k = kind % 6;
  return (c, W, H) => {
    if (type === 'blueprint') {
      c.fillStyle = '#1d3a5c';
      c.fillRect(0, 0, W, H);
      c.strokeStyle = 'rgba(210,230,255,.25)';
      c.lineWidth = 1;
      for (let i = 0; i < W; i += 32) {
        c.beginPath();
        c.moveTo(i, 0);
        c.lineTo(i, H);
        c.moveTo(0, i);
        c.lineTo(W, i);
        c.stroke();
      }
      c.strokeStyle = '#e6f0ff';
      c.lineWidth = 3;
      const cx = W / 2;
      const cy = H / 2;
      const r = Math.min(W, H) * 0.28;
      c.beginPath();
      c.arc(cx, cy, r, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.arc(cx, cy, r * 0.35, 0, Math.PI * 2);
      c.stroke();
      const n = 8 + k * 2;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        c.beginPath();
        c.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        c.lineTo(cx + Math.cos(a) * r * 1.18, cy + Math.sin(a) * r * 1.18);
        c.stroke();
      }
      c.beginPath();
      c.moveTo(W * 0.1, H * 0.85);
      c.lineTo(W * 0.4, H * 0.85);
      c.lineTo(W * 0.4, H * 0.65 + k * 6);
      c.moveTo(W * 0.6, H * 0.15);
      c.lineTo(W * 0.9, H * 0.15);
      c.lineTo(W * 0.9, H * 0.4);
      c.stroke();
      c.fillStyle = '#e6f0ff';
      c.font = `${Math.round(H * 0.06)}px ${SERIF}`;
      c.fillText(`ЧЕРТЁЖ № ${104 + k * 37}`, W * 0.06, H * 0.94);
      return;
    }
    if (type === 'poster') {
      const bg = ['#7a1f17', '#c9b68a', '#23303a', '#b98a2e', '#3a2a1c', '#5c1a1a'][k];
      const fg = ['#f1dca6', '#2a1a10', '#e8d9b0', '#1d1308', '#f0d9a0', '#e8d9b0'][k];
      c.fillStyle = bg;
      c.fillRect(0, 0, W, H);
      c.strokeStyle = fg;
      c.lineWidth = 8;
      c.strokeRect(14, 14, W - 28, H - 28);
      c.fillStyle = fg;
      c.textAlign = 'center';
      const titles = ['ГИЛЬДИЯ ЧАСОВЩИКОВ', 'РОЗЫСК', 'ЧИСТКА — НАШ ДОЛГ', 'ДИРИЖАБЛИ В ЗЕНИТ', 'ОСТОРОЖНО: ПАР', 'РЖАВЫЕ — ВРАГИ'];
      const subs = ['Порядок. Точность. Вечность.', 'Особо опасен', 'Нижний ярус должен быть очищен', 'Ежедневные рейсы', 'Высокое давление', 'Не верь Ржавым'];
      c.font = `bold ${Math.round(W * 0.085)}px ${SERIF}`;
      c.fillText(titles[k], W / 2, H * 0.16, W * 0.86);
      const cx = W / 2;
      const cy = H * 0.5;
      c.lineWidth = 10;
      c.beginPath();
      c.arc(cx, cy, W * 0.2, 0, Math.PI * 2);
      c.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        c.beginPath();
        c.moveTo(cx + Math.cos(a) * W * 0.2, cy + Math.sin(a) * W * 0.2);
        c.lineTo(cx + Math.cos(a) * W * 0.25, cy + Math.sin(a) * W * 0.25);
        c.stroke();
      }
      if (k === 1) {
        c.beginPath();
        c.arc(cx, cy - W * 0.04, W * 0.07, 0, Math.PI * 2);
        c.fill();
        c.fillRect(cx - W * 0.11, cy + W * 0.04, W * 0.22, W * 0.14);
      } else if (k === 3) {
        c.beginPath();
        c.ellipse(cx, cy, W * 0.16, W * 0.07, 0, 0, Math.PI * 2);
        c.fill();
        c.fillRect(cx - W * 0.05, cy + W * 0.06, W * 0.1, W * 0.05);
      } else {
        c.beginPath();
        c.moveTo(cx, cy - W * 0.12);
        c.lineTo(cx + W * 0.1, cy + W * 0.1);
        c.lineTo(cx - W * 0.1, cy + W * 0.1);
        c.closePath();
        c.stroke();
      }
      c.font = `${Math.round(W * 0.06)}px ${SERIF}`;
      c.fillText(subs[k], W / 2, H * 0.9, W * 0.86);
      return;
    }
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, ['#3b2a1a', '#6b4a2a', '#22303a', '#4a3a22', '#2a2218', '#51361f'][k]);
    g.addColorStop(1, ['#17100a', '#c98a4a', '#8a5a34', '#1a1410', '#6a4a2a', '#1c120a'][k]);
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(20,12,6,.85)';
    if (k === 0 || k === 4) {
      c.beginPath();
      c.arc(W * 0.5, H * 0.36, H * 0.14, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.ellipse(W * 0.5, H * 0.95, W * 0.28, H * 0.42, 0, 0, Math.PI * 2);
      c.fill();
    } else if (k === 1) {
      for (let i = 0; i < 7; i++) c.fillRect(W * (0.05 + i * 0.13), H * (0.45 + (i % 3) * 0.1), W * 0.07, H * 0.6);
      c.beginPath();
      c.ellipse(W * 0.7, H * 0.25, W * 0.14, H * 0.05, 0, 0, Math.PI * 2);
      c.fill();
    } else {
      c.beginPath();
      c.arc(W * 0.5, H * 0.5, Math.min(W, H) * 0.25, 0, Math.PI * 2);
      c.strokeStyle = 'rgba(20,12,6,.85)';
      c.lineWidth = 10;
      c.stroke();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        c.fillRect(W * 0.5 + Math.cos(a) * Math.min(W, H) * 0.27 - 6, H * 0.5 + Math.sin(a) * Math.min(W, H) * 0.27 - 6, 12, 12);
      }
    }
  };
}

function framed(P, type, o, defW, defH) {
  const b = builder(P);
  const g = b.g;
  const w = o.w ?? defW;
  const h = o.h ?? defH;
  const kind = o.kind ?? 0;
  const mat = canvasMaterial(`${type}|${kind}`, 256, Math.round((256 * h) / w), art(type, kind), { roughness: 0.85 });
  b.add(mat, T(g, g.quad(w, h), 0, 0, 0.025));
  const fm = type === 'poster' ? null : type === 'blueprint' ? 'wood_dark' : 'gold';
  if (fm) {
    b.add(fm, T(g, g.box(w + 0.12, 0.06, 0.05), 0, h / 2 + 0.03, 0), T(g, g.box(w + 0.12, 0.06, 0.05), 0, -h / 2 - 0.03, 0), T(g, g.box(0.06, h, 0.05), -w / 2 - 0.03, 0, 0), T(g, g.box(0.06, h, 0.05), w / 2 + 0.03, 0, 0));
    b.add('wood_dark', T(g, g.box(w, h, 0.02), 0, 0, 0));
  } else b.add('parchment', T(g, g.box(w + 0.02, h + 0.02, 0.01), 0, 0, 0.012));
  return b.done();
}

export const PROPS_DECOR = {
  planter(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const w = o.w ?? 1.2;
    const rng = P.rng;
    b.add('stone_smooth', T(g, g.bevelBox(w, 0.5, 0.5, 0.03), 0, 0.25, 0), T(g, g.bevelBox(w + 0.08, 0.08, 0.58, 0.02), 0, 0.5, 0));
    b.add('dirt', T(g, g.box(w - 0.1, 0.04, 0.4), 0, 0.53, 0));
    if (o.flowers !== false) {
      const cols = ['fabric_red', 'fabric_green', 'gold', 'white', 'glow_amber'];
      for (let i = 0; i < 14; i++) {
        const x = (rng.next() - 0.5) * (w - 0.2);
        const z = (rng.next() - 0.5) * 0.32;
        const hh = 0.12 + rng.next() * 0.2;
        b.add('hedge', T(g, g.cyl(0.008, 0.008, hh, 4), x, 0.55 + hh / 2, z));
        b.add(rng.pick(cols), T(g, g.sphere(0.035, 6, 5), x, 0.56 + hh, z));
      }
    }
    b.col(-w / 2, 0, -0.25, w / 2, 0.55, 0.25, 'stone');
    return b.done();
  },
  tree(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const h = o.h ?? 5;
    const r = o.r ?? 2.2;
    const rng = P.rng;
    const kind = o.kind || 'oak';
    b.add('wood_dark', T(g, g.cyl(h * 0.035, h * 0.06, h * 0.55, 10), 0, h * 0.275, 0));
    for (let i = 0; i < 4; i++) {
      const a = rng.range(0, Math.PI * 2);
      b.add('wood_dark', T(g, g.cyl(h * 0.012, h * 0.028, h * 0.3, 6), Math.cos(a) * r * 0.22, h * 0.6, Math.sin(a) * r * 0.22, Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7));
    }
    const leaf = kind === 'brass' ? 'brass' : 'hedge';
    if (kind === 'cypress') {
      b.add(leaf, T(g, g.cone(r * 0.42, h * 0.75, 12), 0, h * 0.6, 0));
    } else {
      for (let i = 0; i < 9; i++) {
        const a = rng.range(0, Math.PI * 2);
        const d = rng.range(0, r * 0.5);
        const s = r * rng.range(0.32, 0.55);
        b.add(leaf, T(g, g.sphere(s, 9, 7), Math.cos(a) * d, h * rng.range(0.6, 0.9), Math.sin(a) * d, 0, 0, 0, [1, rng.range(0.7, 0.95), 1]));
      }
    }
    b.col(-0.25, 0, -0.25, 0.25, h * 0.55, 0.25);
    return b.done();
  },
  hedge(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const len = o.len ?? 4;
    const h = o.h ?? 1.2;
    const t = o.thick ?? 0.7;
    b.add('hedge', T(g, g.bevelBox(len, h, t, 0.12, 1, 3), 0, h / 2, 0));
    b.col(-len / 2, 0, -t / 2, len / 2, h, t / 2, 'dirt');
    return b.done();
  },
  fountain(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const r = o.r ?? 2.2;
    b.add('stone_smooth', T(g, g.lathe([[r, 0], [r, 0.5], [r * 0.9, 0.5], [r * 0.9, 0.3], [0.01, 0.3]], 28), 0, 0, 0));
    b.add('stone_smooth', T(g, g.cyl(0.22, 0.3, 1.4, 14), 0, 0.9, 0), T(g, g.lathe([[0.05, 0], [0.9, 0.18], [0.95, 0.3], [0.85, 0.3], [0.05, 0.1]], 20), 0, 1.55, 0), T(g, g.cyl(0.1, 0.16, 0.5, 10), 0, 2.0, 0));
    b.add('brass', T(g, g.sphere(0.16, 12, 10), 0, 2.32, 0));
    b.add('water', T(g, g.cyl(r * 0.89, r * 0.89, 0.04, 28), 0, 0.42, 0), T(g, g.cyl(0.84, 0.84, 0.03, 20), 0, 1.82, 0));
    b.col(-r, 0, -r, r, 0.5, r, 'stone');
    b.col(-0.3, 0.5, -0.3, 0.3, 2.4, 0.3, 'stone');
    return b.done();
  },
  statue(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const h = o.h ?? 2.6;
    const kind = o.kind || 'founder';
    const s = h / 2.6;
    b.add('stone_smooth', T(g, g.bevelBox(0.9 * s, 0.5 * s, 0.9 * s, 0.03), 0, 0.25 * s, 0), T(g, g.bevelBox(0.75 * s, 0.5 * s, 0.75 * s, 0.03), 0, 0.75 * s, 0));
    b.add('brass', T(g, g.lathe([[0.3 * s, 0], [0.26 * s, 0.5 * s], [0.2 * s, 0.9 * s], [0.24 * s, 1.05 * s], [0.1 * s, 1.15 * s]], 12), 0, 1.0 * s, 0), T(g, g.sphere(0.14 * s, 12, 10), 0, 2.25 * s, 0));
    b.add('brass', T(g, g.cyl(0.06 * s, 0.07 * s, 0.6 * s, 8), 0.3 * s, 1.85 * s, 0, 0, 0, kind === 'founder' ? -2.4 : -0.4), T(g, g.cyl(0.06 * s, 0.07 * s, 0.6 * s, 8), -0.3 * s, 1.65 * s, 0, 0, 0, 0.25));
    if (kind === 'founder') b.add('brass', T(g, g.cyl(0.13 * s, 0.13 * s, 0.2 * s, 12), 0, 2.48 * s, 0), T(g, g.cyl(0.2 * s, 0.2 * s, 0.02 * s, 12), 0, 2.38 * s, 0));
    else if (kind === 'automaton') b.add('copper', T(g, g.gear({ r: 0.12 * s, teeth: 10, thick: 0.04 * s, hole: 0.03 * s }), 0, 1.85 * s, 0.22 * s));
    else for (const sx of [-1, 1]) b.add('brass', T(g, g.box(0.03 * s, 0.9 * s, 0.5 * s), sx * 0.2 * s, 2.0 * s, -0.3 * s, 0.3, sx * 0.5, 0));
    b.col(-0.45 * s, 0, -0.45 * s, 0.45 * s, h, 0.45 * s, 'stone');
    return b.done();
  },
  tombstone(P) {
    const b = builder(P);
    const g = b.g;
    b.add('stone_dark', T(g, g.bevelBox(0.9, 0.14, 0.4, 0.02), 0, 0.07, 0), T(g, g.bevelBox(0.62, 0.8, 0.14, 0.02), 0, 0.54, 0), T(g, g.cyl(0.31, 0.31, 0.14, 16), 0, 0.94, 0, Math.PI / 2));
    b.add('brass', T(g, g.gear({ r: 0.09, teeth: 8, thick: 0.02, hole: 0.02 }), 0, 0.7, 0.075));
    b.col(-0.45, 0, -0.2, 0.45, 1.2, 0.2, 'stone');
    return b.done();
  },
  gramophone(P) {
    const b = builder(P);
    const g = b.g;
    b.add('wood_panel', T(g, g.bevelBox(0.4, 0.18, 0.4, 0.015), 0, 0.09, 0), T(g, g.cyl(0.03, 0.04, 0.3, 8), 0.12, 0.33, -0.1, 0, 0, -0.3));
    b.add('brass', T(g, g.lathe([[0.02, 0], [0.06, 0.15], [0.14, 0.3], [0.26, 0.42]], 14), 0.08, 0.46, -0.1, 0.9, 0, -0.5));
    const disc = b.mesh('black', T(g, g.cyl(0.15, 0.15, 0.012, 20), 0, 0, 0));
    disc.position.set(0, 0.19, 0);
    const lbl = b.mesh('fabric_red', T(g, g.cyl(0.05, 0.05, 0.014, 12), 0, 0, 0));
    lbl.position.set(0, 0.192, 0);
    b.dyn(() => {
      b.ud._d = disc;
      b.ud._l = lbl;
    });
    b.anim((t) => {
      if (b.ud._d) b.ud._d.rotation.y = t * 3;
    });
    b.col(-0.2, 0, -0.2, 0.2, 0.2, 0.2);
    const grp = b.done();
    grp.add(disc, lbl);
    return grp;
  },
  music_box(P) {
    const b = builder(P);
    const g = b.g;
    b.add('wood_panel', T(g, g.bevelBox(0.3, 0.1, 0.2, 0.01), 0, 0.05, 0), T(g, g.box(0.3, 0.015, 0.2), 0, 0.19, -0.13, -1.1));
    b.add('brass', T(g, g.box(0.26, 0.012, 0.16), 0, 0.105, 0));
    const cyl = b.mesh('brass_polished', T(g, g.cyl(0.025, 0.025, 0.16, 10), 0, 0, 0, 0, 0, Math.PI / 2));
    cyl.position.set(0, 0.14, 0);
    b.dyn(() => (b.ud._c = cyl));
    b.anim((t) => {
      if (b.ud._c) b.ud._c.rotation.x = t * 1.5;
    });
    const grp = b.done();
    grp.add(cyl);
    return grp;
  },
  telescope(P) {
    const b = builder(P);
    const g = b.g;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      b.add('wood_dark', T(g, g.cyl(0.02, 0.03, 1.3, 6), Math.cos(a) * 0.3, 0.6, Math.sin(a) * 0.3, Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45));
    }
    b.add('brass', T(g, g.cyl(0.07, 0.09, 1.2, 14), 0, 1.35, 0.1, 1.05), T(g, g.cyl(0.1, 0.1, 0.1, 14), 0, 1.35, 0.1, 1.05), T(g, g.sphere(0.1, 12, 10), 0, 1.25, 0));
    b.add('glass', T(g, g.cyl(0.085, 0.085, 0.01, 14), 0, 1.66, 0.62, 1.05));
    b.col(-0.3, 0, -0.3, 0.3, 1.6, 0.3, 'metal');
    return b.done();
  },
  orrery(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const r = o.r ?? 1.5;
    b.add('wood_dark', T(g, g.cyl(r * 0.5, r * 0.6, 0.2, 20), 0, 0.1, 0), T(g, g.cyl(0.05, 0.08, 1.0, 10), 0, 0.7, 0));
    b.add('brass', T(g, g.torus(r * 0.9, 0.02, 6, 32), 0, 1.2, 0, Math.PI / 2), T(g, g.torus(r * 0.6, 0.015, 6, 28), 0, 1.2, 0, Math.PI / 2));
    b.add('glow_gold', T(g, g.sphere(0.16, 14, 12), 0, 1.25, 0));
    b.light(0, 1.3, 0, 0xffd76a, 16, 8, 0.03);
    const arms = [];
    const grp = b.done();
    const radii = [0.4, 0.7, 1.05, 1.4];
    const sizes = [0.05, 0.08, 0.1, 0.07];
    const mats = ['copper', 'brass_polished', 'copper_oxidized', 'steel'];
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group();
      arm.position.y = 1.2;
      arm.userData.dynamic = true;
      const rr = radii[i] * (r / 1.5);
      const geo = g.merge([T(g, g.box(rr, 0.015, 0.015), rr / 2, 0, 0), T(g, g.cyl(0.008, 0.008, 0.14, 6), rr, 0.07, 0)]);
      arm.add(b.mesh('brass', geo));
      const pl = b.mesh(mats[i], T(g, g.sphere(sizes[i] * (r / 1.5), 10, 8), rr, 0.16, 0));
      arm.add(pl);
      arm.rotation.y = i * 1.7;
      grp.add(arm);
      arms.push(arm);
    }
    grp.userData.animate = (t) => {
      for (let i = 0; i < arms.length; i++) arms[i].rotation.y = i * 1.7 + t * (0.5 / (i + 1));
    };
    b.col(-r * 0.6, 0, -r * 0.6, r * 0.6, 1.4, r * 0.6, 'wood');
    return grp;
  },
  globe(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const r = o.r ?? 0.4;
    b.add('wood_dark', T(g, g.cyl(r * 0.5, r * 0.6, 0.06, 14), 0, 0.03, 0), T(g, g.cyl(0.025, 0.03, r * 1.2, 8), 0, r * 0.6, 0));
    b.add('brass', T(g, g.torus(r * 1.05, 0.012, 6, 24), 0, r * 1.3, 0));
    b.add('copper_oxidized', T(g, g.sphere(r, 16, 12), 0, r * 1.3, 0, 0, 0, 0.4));
    return b.done();
  },
  book_pile(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const rng = P.rng;
    const n = o.n ?? 4;
    const cols = ['fabric_red', 'fabric_green', 'fabric_dark', 'leather', 'canvas'];
    let y = 0;
    for (let i = 0; i < n; i++) {
      const w = 0.2 + rng.next() * 0.08;
      const t = 0.03 + rng.next() * 0.03;
      b.add(rng.pick(cols), T(g, g.bevelBox(w, t, w * 1.4, 0.006), (rng.next() - 0.5) * 0.04, y + t / 2, (rng.next() - 0.5) * 0.04, 0, rng.range(-0.4, 0.4)));
      b.add('parchment', T(g, g.box(w - 0.02, t - 0.008, w * 1.4 - 0.01), (rng.next() - 0.5) * 0.04, y + t / 2, (rng.next() - 0.5) * 0.04, 0, 0));
      y += t;
    }
    return b.done();
  },
  papers(P) {
    const b = builder(P);
    const g = b.g;
    const rng = P.rng;
    for (let i = 0; i < 5; i++) b.add('parchment', T(g, g.box(0.21, 0.004, 0.3), (rng.next() - 0.5) * 0.4, 0.004 + i * 0.003, (rng.next() - 0.5) * 0.4, 0, rng.range(-1, 1)));
    return b.done();
  },
  bottles(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const rng = P.rng;
    const n = o.n ?? 3;
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 0.12;
      const hh = 0.18 + rng.next() * 0.1;
      b.add(rng.chance(0.5) ? 'glass' : 'copper_oxidized', T(g, g.lathe([[0.04, 0], [0.045, hh * 0.6], [0.015, hh * 0.8], [0.015, hh]], 10), x, 0, (rng.next() - 0.5) * 0.08));
    }
    return b.done();
  },
  tools(P) {
    const b = builder(P);
    const g = b.g;
    b.add('iron', T(g, g.box(0.3, 0.02, 0.04), 0, 0.012, 0, 0, 0.4), T(g, g.box(0.06, 0.03, 0.12), 0.14, 0.016, 0.06, 0, 0.4), T(g, g.box(0.26, 0.025, 0.03), -0.05, 0.014, -0.12, 0, -0.5), T(g, g.box(0.09, 0.05, 0.05), -0.17, 0.026, -0.06, 0, -0.5));
    b.add('wood_dark', T(g, g.cyl(0.018, 0.018, 0.28, 6), 0.08, 0.02, -0.12, Math.PI / 2, 0, 1.2));
    return b.done();
  },
  stove(P) {
    const b = builder(P);
    const g = b.g;
    b.add('iron', T(g, g.bevelBox(0.7, 0.75, 0.55, 0.03), 0, 0.55, 0), T(g, g.cyl(0.09, 0.09, 1.6, 10), 0.15, 1.7, -0.12), T(g, g.box(0.8, 0.05, 0.65), 0, 0.95, 0));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add('iron', T(g, g.cyl(0.03, 0.04, 0.18, 6), sx * 0.28, 0.09, sz * 0.2));
    b.add('glow_ember', T(g, g.box(0.3, 0.2, 0.02), 0, 0.5, 0.28));
    b.add('brass', T(g, g.box(0.36, 0.26, 0.02), 0, 0.5, 0.27));
    b.light(0, 0.5, 0.6, 0xff6a1a, 18, 6, 0.35);
    b.emit('smoke', [0.15, 2.5, -0.12], [0, 1, 0], 0.5, 0.3);
    b.col(-0.4, 0, -0.3, 0.4, 1.0, 0.3, 'metal');
    return b.done();
  },
  painting(P, o = {}) {
    return framed(P, 'painting', o, 1.2, 0.9);
  },
  poster(P, o = {}) {
    return framed(P, 'poster', o, 0.8, 1.1);
  },
  blueprint_board(P, o = {}) {
    return framed(P, 'blueprint', o, 1.6, 1.1);
  },
  banner(P, o = {}) {
    const b = builder(P);
    const g = b.g;
    const w = o.w ?? 1.2;
    const h = o.h ?? 3;
    b.add(o.mat || 'fabric_red', T(g, g.box(w, h, 0.02), 0, -h / 2, 0.02));
    b.add('gold', T(g, g.gear({ r: w * 0.3, teeth: 12, thick: 0.02, hole: w * 0.08 }), 0, -h * 0.35, 0.04), T(g, g.box(w, 0.05, 0.03), 0, 0, 0.02));
    b.add('brass', T(g, g.cyl(0.025, 0.025, w + 0.2, 8), 0, 0, 0.02, 0, 0, Math.PI / 2));
    return b.done();
  },
};

import * as THREE from 'three';
