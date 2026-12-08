import './style.css';
import { G, bus, EV } from '../core/globals.js';
import { buildScreens, installScreens } from './ui_screens.js';

export function el(tag, cls, parent, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  if (parent) parent.appendChild(e);
  return e;
}

export function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const TOUCH_BTNS = [
  ['fire', 'ОГОНЬ', 'right:3vw;bottom:20vh', 1.5], ['alt', 'ГРАН', 'right:calc(3vw + 17vh);bottom:9vh'], ['reload', 'ПЕРЕЗ', 'right:calc(3vw + 9vh);bottom:36vh'], ['jump', 'ПРЫЖ', 'right:3vw;bottom:42vh'],
  ['crouch', 'ПРИСЕД', 'right:calc(3vw + 17vh);bottom:24vh'], ['sprint', 'БЕГ', 'right:calc(3vw + 9vh);bottom:50vh'], ['interact', 'ДЕЙСТВ', 'right:calc(3vw + 26vh);bottom:9vh'], ['lantern', 'ФОНАРЬ', 'right:calc(3vw + 17vh);bottom:40vh'],
  ['nextWeapon', 'ОРУЖ', 'right:calc(3vw + 26vh);bottom:24vh'], ['journal', 'ЖУРН', 'right:calc(3vw + 3vh);top:9vh'], ['pause', 'ПАУЗА', 'right:3vw;top:3vh'],
];

export class UI {
  constructor(root) {
    this.root = root;
    this.handlers = {};
    this.state = 'loading';
    this.touchOn = false;
    this.timers = {};
    this.dlg = null;
    this.build();
    this.screens = this.buildScreens();
    this.bindBus();
    globalThis.addEventListener?.('keydown', (e) => this.onKey(e));
    const cv = document.getElementById('game');
    if (cv && cv.addEventListener) cv.addEventListener('click', () => {
      if (G.state === 'playing' && G.input && !this.touchOn) G.input.requestLock();
    });
  }

  on(name, fn) {
    (this.handlers[name] || (this.handlers[name] = [])).push(fn);
    return () => {
      const l = this.handlers[name];
      const i = l.indexOf(fn);
      if (i >= 0) l.splice(i, 1);
    };
  }

  emit(name, p) {
    for (const fn of (this.handlers[name] || []).slice()) fn(p);
  }

  trigger(name, p) {
    this.emit(name, p);
  }

  t(key, def) {
    const T = (G.story && G.story.data && G.story.data.TEXT) || {};
    return T[key] || def;
  }

  setState(state) {
    this.state = state;
    this.root.dataset.state = state;
    this.touch.classList.toggle('on', this.touchOn && (state === 'playing' || state === 'dialogue'));
    if (state === 'menu' || state === 'loading' || state === 'ending') this.hud.setVisible(false);
    if (state === 'playing') {
      this.dlgEl.classList.remove('on');
      this.dlg = null;
    }
  }

  build() {
    const r = this.root;
    this.fadeEl = el('div', 'fade', r);
    this.hudEl = el('div', 'hud', r);
    const h = this.hudEl;
    const obj = el('div', 'obj', h);
    const hp = el('div', 'hp', h);
    const lab = el('div', 'lab', hp);
    const hpL = el('span', '', lab, 'ЗДОРОВЬЕ');
    const hpN = el('span', '', lab, '100');
    const hpB = el('i', '', el('div', 'meter', hp));
    const stB = el('i', '', el('div', 'st', hp));
    const am = el('div', 'ammo', h);
    const wn = el('div', 'wn', am, '');
    const mag = el('div', 'mag', am, '0');
    const res = el('div', 'res', am, '');
    const rl = el('i', '', el('div', 'rl', am));
    const slots = el('div', 'slots', h);
    const prompt = el('div', 'prompt', h);
    const comp = el('div', 'comp', h);
    const mk = el('div', 'mk', h);
    const mkT = el('span', '', mk, '');
    const cross = el('div', 'cross', h);
    const cd = el('i', 'd', cross);
    const c4 = [0, 1, 2, 3].map(() => el('i', '', cross));
    const dmg = el('div', 'dmg', h);
    const self = this;
    let last = {};
    this.hud = {
      setVisible(b) { h.classList.toggle('on', !!b); },
      setHealth(c, m) {
        const k = Math.max(0, Math.round(c)) + '/' + m;
        if (last.hp === k) return;
        last.hp = k;
        hpN.textContent = Math.max(0, Math.round(c));
        hpB.style.width = Math.max(0, Math.min(100, (c / m) * 100)) + '%';
        hpL.textContent = self.t('hud_health', 'ЗДОРОВЬЕ');
      },
      setStamina(v) { stB.style.width = Math.max(0, Math.min(100, v * 100)) + '%'; },
      setLantern() {},
      setCogs(n) { last.cogs = n; },
      setAmmo(a) {
        const k = a.name + '|' + a.mag + '|' + a.reserve + '|' + (a.reloading == null ? '-' : Math.round(a.reloading * 20));
        if (last.am === k) return;
        last.am = k;
        wn.textContent = a.name || '';
        mag.textContent = a.magSize ? a.mag : '∞';
        res.textContent = a.magSize ? '/ ' + a.reserve : '';
        rl.parentNode.style.visibility = a.reloading == null ? 'hidden' : 'visible';
        if (a.reloading != null) rl.style.width = a.reloading * 100 + '%';
      },
      setWeapons(list) {
        const k = list.map((w) => w.id + (w.active ? '*' : '') + (w.owned ? '' : 'x')).join(',');
        if (last.sl === k) return;
        last.sl = k;
        slots.innerHTML = '';
        for (const w of list) if (w.owned) el('div', 'slot' + (w.active ? ' act' : ''), slots, esc(w.name.split(' ')[0]));
      },
      setObjective(t) {
        if (last.ob === t) return;
        last.ob = t;
        obj.textContent = t || '';
        obj.style.display = t ? 'block' : 'none';
      },
      setPrompt(t) {
        if (last.pr === t) return;
        last.pr = t;
        prompt.textContent = t || '';
        prompt.classList.toggle('on', !!t);
      },
      setCrosshair(c) {
        cross.style.display = c.visible ? 'block' : 'none';
        const g = 5 + (c.spread || 0) * 26;
        const L = 7;
        c4[0].style.cssText = `left:${-g - L}px;top:-1px;width:${L}px;height:2px`;
        c4[1].style.cssText = `left:${g}px;top:-1px;width:${L}px;height:2px`;
        c4[2].style.cssText = `left:-1px;top:${-g - L}px;width:2px;height:${L}px`;
        c4[3].style.cssText = `left:-1px;top:${g}px;width:2px;height:${L}px`;
      },
      hitMarker() {
        cross.classList.add('hit');
        setTimeout(() => cross.classList.remove('hit'), 120);
      },
      damageFrom(a) {
        dmg.style.transform = `rotate(${a}rad)`;
        dmg.style.transition = 'none';
        dmg.style.opacity = '1';
        requestAnimationFrame(() => {
          dmg.style.transition = 'opacity .9s';
          dmg.style.opacity = '0';
        });
      },
      setMarker(x, y, d, v) {
        mk.classList.toggle('on', !!v);
        if (!v) return;
        mk.style.left = x + 'px';
        mk.style.top = y + 'px';
        mkT.textContent = Math.round(d) + ' м';
      },
      setCompass(yaw, marks) {
        const W = comp.clientWidth || 420;
        const half = W / 2;
        const span = Math.PI / 2;
        let html = '';
        const names = ['С', 'В', 'Ю', 'З'];
        for (let i = 0; i < 8; i++) {
          const rel = i * (Math.PI / 4) - yaw;
          const x = half + (Math.atan2(Math.sin(rel), Math.cos(rel)) / span) * half;
          if (Math.abs(x - half) < half) html += `<span style="left:${x}px">${i % 2 ? '·' : names[i / 2]}</span>`;
        }
        for (const m of marks || []) {
          const rel = m.angle - yaw;
          const x = half + (Math.atan2(Math.sin(rel), Math.cos(rel)) / span) * half;
          html += `<span class="o" style="left:${Math.max(8, Math.min(W - 8, x))}px">◆</span>`;
        }
        comp.innerHTML = html;
      },
    };
    void cd;
    this.toasts = el('div', 'toasts', r);
    this.bannerEl = el('div', 'banner', r);
    this.hintEl = el('div', 'hint', r);
    this.subtEl = el('div', 'subt', r);
    this.zoneEl = el('div', 'zone', r);
    this.cardEl = el('div', 'card', r);
    this.dlgEl = el('div', 'dlg panel', r);
    this.dlgEl.addEventListener('click', (e) => {
      if (e.target && e.target.classList && e.target.classList.contains('ch')) return;
      this.emit('dialogue:next');
    });
    this.touch = el('div', 'touch', r);
    this.buildTouch();
  }

  buildTouch() {
    const t = this.touch;
    const inp = () => G.input;
    const joy = el('div', 'joy', t);
    const knob = el('i', '', joy);
    let jid = null;
    const jmove = (e) => {
      const r = joy.getBoundingClientRect();
      let x = ((e.clientX - r.left) / r.width) * 2 - 1;
      let y = ((e.clientY - r.top) / r.height) * 2 - 1;
      const l = Math.hypot(x, y);
      if (l > 1) {
        x /= l;
        y /= l;
      }
      knob.style.transform = `translate(${x * 40}%, ${y * 40}%)`;
      if (inp()) inp().setVirtualMove(x, -y);
    };
    const jend = () => {
      jid = null;
      knob.style.transform = '';
      if (inp()) inp().setVirtualMove(0, 0);
    };
    joy.addEventListener('pointerdown', (e) => {
      jid = e.pointerId;
      joy.setPointerCapture?.(e.pointerId);
      jmove(e);
    });
    joy.addEventListener('pointermove', (e) => {
      if (e.pointerId === jid) jmove(e);
    });
    joy.addEventListener('pointerup', jend);
    joy.addEventListener('pointercancel', jend);
    const look = el('div', 'look', t);
    const lmap = new Map();
    const lmove = (e) => {
      const p = lmap.get(e.pointerId);
      if (!p || !inp()) return;
      inp().addVirtualLook((e.clientX - p.x) * 0.0052, (e.clientY - p.y) * 0.0052);
      p.x = e.clientX;
      p.y = e.clientY;
    };
    look.addEventListener('pointerdown', (e) => {
      lmap.set(e.pointerId, { x: e.clientX, y: e.clientY });
      look.setPointerCapture?.(e.pointerId);
    });
    look.addEventListener('pointermove', lmove);
    const lend = (e) => lmap.delete(e.pointerId);
    look.addEventListener('pointerup', lend);
    look.addEventListener('pointercancel', lend);
    this.sprintOn = false;
    for (const [act, label, pos, k] of TOUCH_BTNS) {
      const b = el('button', 'tb', t, label);
      b.style.cssText = pos + (k ? `;width:${11 * k}vh;height:${11 * k}vh;max-width:${68 * k}px;max-height:${68 * k}px` : '');
      const down = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!inp()) return;
        if (act === 'sprint') {
          this.sprintOn = !this.sprintOn;
          b.classList.toggle('act', this.sprintOn);
          inp().setVirtualAction('sprint', this.sprintOn);
          return;
        }
        if (act === 'nextWeapon' || act === 'journal' || act === 'pause' || act === 'jump' || act === 'interact' || act === 'lantern' || act === 'reload' || act === 'alt') inp().tapVirtual(act);
        else inp().setVirtualAction(act, true);
      };
      const up = (e) => {
        e.preventDefault();
        if (act !== 'sprint' && inp()) inp().setVirtualAction(act, false);
      };
      b.addEventListener('pointerdown', down);
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
      b.addEventListener('pointerleave', up);
    }
  }

  setTouch(enabled) {
    this.touchOn = !!enabled;
    this.touch.classList.toggle('on', this.touchOn && (this.state === 'playing' || this.state === 'dialogue'));
    if (G.input) G.input.setTouchMode(this.touchOn);
  }

  bindBus() {
    bus.on(EV.UI_TOAST, (e) => this.toast(e.text, e.icon));
    bus.on(EV.UI_OBJECTIVE, (e) => this.banner(this.t('objective_updated', 'Новая цель'), e.text));
    bus.on(EV.UI_HINT, (e) => this.hint(e.text, e.seconds));
    bus.on(EV.UI_BANNER, (e) => this.banner(e.text, e.sub));
  }

  onKey(e) {
    if (this.state !== 'dialogue' || !this.dlg) return;
    if (e.code === 'Space' || e.code === 'Enter') this.emit('dialogue:next');
    else if (/^Digit[1-9]$/.test(e.code) && this.dlg.choices) this.emit('dialogue:choose', Number(e.code.slice(5)) - 1);
  }

  _flash(node, key, ms) {
    node.classList.add('on');
    clearTimeout(this.timers[key]);
    this.timers[key] = setTimeout(() => node.classList.remove('on'), ms);
  }

  loading(p, text) {
    if (this.screens && this.screens.loading) this.screens.loading(p, text);
  }

  toast(text, icon) {
    const t = el('div', 'toast', this.toasts, esc(text));
    void icon;
    while (this.toasts.children.length > 5) this.toasts.removeChild(this.toasts.firstChild);
    setTimeout(() => t.remove?.(), 3700);
  }

  banner(text, sub) {
    this.bannerEl.innerHTML = `<b>${esc(text)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}`;
    this._flash(this.bannerEl, 'banner', 3600);
  }

  hint(text, seconds = 5) {
    this.hintEl.textContent = text;
    this._flash(this.hintEl, 'hint', seconds * 1000);
  }

  subtitle(speaker, text, seconds = 4) {
    this.subtEl.innerHTML = (speaker ? `<b>${esc(speaker)}</b>` : '') + esc(text);
    this._flash(this.subtEl, 'subt', seconds * 1000);
  }

  zoneTitle(text) {
    this.zoneEl.textContent = text;
    this._flash(this.zoneEl, 'zone', 3200);
  }

  titleCard(title, subtitle, text) {
    const c = this.cardEl;
    c.innerHTML = `<div class="gear"></div><h1 class="title">${esc(title)}</h1><div class="sub">${esc(subtitle || '')}</div><p>${esc(text || '')}</p><div class="sub" style="opacity:.5">нажмите, чтобы продолжить</div>`;
    c.classList.add('on');
    return new Promise((res) => {
      let done = false;
      const fin = () => {
        if (done) return;
        done = true;
        c.classList.remove('on');
        c.onclick = null;
        res();
      };
      c.onclick = fin;
      setTimeout(fin, 9000);
    });
  }

  fade(to, seconds = 0.5) {
    const f = this.fadeEl;
    f.style.transition = `opacity ${seconds}s`;
    f.style.opacity = String(to);
    return seconds > 0 ? wait(seconds * 1000 + 30) : Promise.resolve();
  }

  dialogue = {
    show: (d) => {
      const b = this.dlgEl;
      this.dlg = d;
      let html = `<div class="who">${esc(d.speaker || '')}</div><div class="txt">${esc(d.text || '')}</div>`;
      if (d.choices && d.choices.length) {
        d.choices.forEach((c, i) => {
          html += `<button class="ch" data-i="${i}"${c.disabled ? ' disabled' : ''}>${i + 1}. ${esc(c.text)}</button>`;
        });
      } else html += '<div class="more">▼</div>';
      b.innerHTML = html;
      b.classList.add('on');
      const btns = b.querySelectorAll ? b.querySelectorAll('.ch') : [];
      for (const btn of btns) {
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          this.emit('dialogue:choose', Number(btn.getAttribute('data-i')));
        });
      }
    },
    hide: () => {
      this.dlgEl.classList.remove('on');
      this.dlg = null;
    },
  };

  isOpen(name) {
    return !!(this.screens && this.screens.isOpen && this.screens.isOpen(name));
  }
}

installScreens(UI, el, esc);
