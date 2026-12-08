function el(tag, cls, parent, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  if (parent) parent.appendChild(e);
  return e;
}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
}

const ROWS = [
  ['quality', 'Качество', 'select', ['low', 'medium', 'high', 'ultra'], ['Низкое', 'Среднее', 'Высокое', 'Ультра']],
  ['renderScale', 'Масштаб рендера', 'range', 0.5, 1, 0.05],
  ['bloom', 'Свечение', 'check'],
  ['shadows', 'Тени', 'check'],
  ['particles', 'Частицы', 'range', 0.2, 1, 0.1],
  ['fov', 'Угол обзора', 'range', 60, 100, 1],
  ['sensitivity', 'Чувствительность', 'range', 0.3, 2.5, 0.1],
  ['invertY', 'Инверсия обзора', 'check'],
  ['master', 'Общая громкость', 'range', 0, 1, 0.05],
  ['music', 'Музыка', 'range', 0, 1, 0.05],
  ['sfx', 'Звуки', 'range', 0, 1, 0.05],
  ['difficulty', 'Сложность', 'select', ['easy', 'normal', 'hard'], ['Лёгкая', 'Обычная', 'Сложная']],
  ['touch', 'Сенсорное управление', 'select', ['auto', 'on', 'off'], ['Авто', 'Вкл', 'Выкл']],
  ['subtitles', 'Субтитры', 'check'],
  ['headBob', 'Покачивание камеры', 'check'],
];
const TABS = [['objectives', 'Задания'], ['quests', 'Квесты'], ['notes', 'Заметки'], ['codex', 'Кодекс'], ['inventory', 'Инвентарь'], ['upgrades', 'Улучшения']];

export function installScreens(UI, el, esc) {
  UI.prototype.buildScreens = function () {
    return buildScreens(this);
  };
}

export function buildScreens(ui) {
  const r = ui.root;
  const S = {};
  const scr = (name, cls) => (S[name] = el('div', 'scr ' + (cls || ''), r));
  const btn = (parent, label, fn, cls) => {
    const b = el('button', 'btn ' + (cls || ''), parent, esc(label));
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      if (ui.snd) ui.snd('ui_click');
      fn();
    });
    return b;
  };
  scr('loading');
  el('div', 'gear', S.loading);
  el('h1', 'title', S.loading, 'МЕДНЫЙ РЕКВИЕМ');
  const lbar = el('i', '', el('div', 'bar', S.loading));
  const ltxt = el('div', 'sub', S.loading, '');
  scr('menu');
  el('div', 'gear', S.menu);
  el('h1', 'title', S.menu, 'МЕДНЫЙ РЕКВИЕМ');
  el('div', 'sub', S.menu, 'Гелиополь, 1889. Часовщик. Город над облаками.');
  const bCont = btn(S.menu, 'Продолжить', () => ui.emit('continue'));
  btn(S.menu, 'Новая игра', () => ui.emit('start'));
  btn(S.menu, 'Настройки', () => openSettings('menu'));
  const bQuit = btn(S.menu, 'Выход', () => ui.emit('quit'));
  scr('pause', 'dim');
  el('h1', 'title', S.pause, 'ПАУЗА');
  btn(S.pause, 'Продолжить', () => ui.emit('resume'));
  btn(S.pause, 'Журнал', () => ui.showJournal('objectives'));
  btn(S.pause, 'Настройки', () => openSettings('pause'));
  btn(S.pause, 'В главное меню', () => ui.emit('toMenu'));
  scr('settings', 'dim');
  el('h1', 'title', S.settings, 'НАСТРОЙКИ');
  const sbody = el('div', 'panel', S.settings);
  sbody.style.cssText = 'max-height:66vh;overflow:auto;padding:10px 14px';
  const srows = {};
  for (const [key, label, type, a, b, c] of ROWS) {
    const row = el('div', 'row', sbody);
    el('span', '', row, esc(label));
    let inp;
    if (type === 'select') {
      inp = el('select', '', row);
      a.forEach((v, i) => {
        const o = el('option', '', inp, esc(b[i]));
        o.value = v;
      });
    } else if (type === 'range') {
      inp = el('input', '', row);
      inp.type = 'range';
      inp.min = a;
      inp.max = b;
      inp.step = c;
      const val = el('span', '', row, '');
      inp.addEventListener('input', () => {
        val.textContent = Number(inp.value).toFixed(2).replace(/\.?0+$/, '');
        set(key, Number(inp.value));
      });
      srows[key] = { inp, val };
      continue;
    } else {
      inp = el('input', '', row);
      inp.type = 'checkbox';
    }
    inp.addEventListener('change', () => set(key, type === 'check' ? inp.checked : inp.value));
    srows[key] = { inp };
  }
  btn(S.settings, 'Назад', () => {
    S.settings.classList.remove('on');
    S[settingsBack].classList.add('on');
  });
  let settingsBack = 'menu';
  function set(key, value) {
    if (key === 'quality' && G_settings()) G_settings().applyQuality(value);
    else if (G_settings()) G_settings().set(key, value);
    ui.emit('settings:changed', { key, value });
  }
  function refreshSettings() {
    const st = G_settings();
    if (!st) return;
    for (const [key, , type] of ROWS) {
      const r2 = srows[key];
      const v = st.get(key);
      if (type === 'check') r2.inp.checked = !!v;
      else if (type === 'select') r2.inp.value = v;
      else {
        r2.inp.value = v;
        r2.val.textContent = Number(v).toFixed(2).replace(/\.?0+$/, '');
      }
    }
  }
  function openSettings(from) {
    settingsBack = from;
    S[from].classList.remove('on');
    refreshSettings();
    S.settings.classList.add('on');
  }
  scr('journal', 'dim');
  el('h1', 'title', S.journal, 'ЖУРНАЛ');
  const tabs = el('div', 'tabs', S.journal);
  const jbody = el('div', 'jbody panel', S.journal);
  let tab = 'objectives';
  const tabBtns = {};
  for (const [id, label] of TABS) {
    tabBtns[id] = el('button', 'tab', tabs, esc(label));
    tabBtns[id].addEventListener('click', () => {
      if (ui.snd) ui.snd('ui_page');
      renderJournal(id);
    });
  }
  btn(S.journal, 'Закрыть', () => ui.emit('journal:closed'));
  const st = () => (globalThis.G && globalThis.G.story) || null;
  function item(parent, cls, title, text) {
    const d = el('div', 'jitem ' + cls, parent);
    if (title) el('b', '', d, esc(title));
    if (text) el('p', '', d, esc(text));
    return d;
  }
  function renderJournal(id) {
    tab = id;
    for (const k in tabBtns) tabBtns[k].classList.toggle('on', k === id);
    jbody.innerHTML = '';
    const s = st();
    if (!s) return;
    if (id === 'objectives') {
      const ch = s.chapter;
      if (ch) el('div', 'jitem act', jbody, `<b>${esc(ch.title)} — ${esc(ch.subtitle || '')}</b>`);
      for (const o of s.getObjectives()) item(jbody, o.done ? 'done' : o.active ? 'act' : '', (o.optional ? '◆ ' : '● ') + o.text, o.done ? 'Выполнено' : o.active ? 'Активно' : 'Недоступно');
    } else if (id === 'quests') {
      const qs = s.getQuests().filter((q) => q.started);
      if (!qs.length) item(jbody, '', 'Пока нет побочных заданий', '');
      for (const q of qs) {
        const d = item(jbody, q.done ? 'done' : 'act', q.title, q.desc);
        for (const stp of q.steps) el('p', '', d, (stp.done ? '✓ ' : '○ ') + esc(stp.text));
      }
    } else if (id === 'notes') {
      const ns = s.getNotes();
      if (!ns.length) item(jbody, '', 'Заметок пока нет', '');
      for (const n of ns) {
        const d = item(jbody, '', n.title, n.author ? `${n.author}, ${n.date || ''}` : '');
        d.classList.add('click');
        d.addEventListener('click', () => showNote(n));
      }
    } else if (id === 'codex') {
      const cs = s.getCodex();
      if (!cs.length) item(jbody, '', 'Кодекс пуст', '');
      const cats = {};
      for (const c of cs) (cats[c.category] || (cats[c.category] = [])).push(c);
      for (const cat of Object.keys(cats)) {
        el('div', 'sub', jbody, esc(cat)).style.margin = '8px 0 2px';
        for (const c of cats[cat]) {
          const d = item(jbody, '', c.title, (c.text || []).join(' ').slice(0, 90) + '…');
          d.classList.add('click');
          d.addEventListener('click', () => showNote({ title: c.title, author: cat, date: '', text: c.text }));
        }
      }
    } else if (id === 'inventory') {
      const inv = s.getInventory();
      const grid = el('div', 'inv', jbody);
      if (!inv.length) item(jbody, '', 'Инвентарь пуст', '');
      for (const it of inv) item(grid, '', it.name + (it.count > 1 ? ' ×' + it.count : ''), it.desc || '');
    } else if (id === 'upgrades') {
      const ups = s.getUpgrades();
      item(jbody, 'act', 'Шестерни: ' + s.cogs(), 'Шестерни добываются в бою и в тайниках.');
      for (const u of ups) {
        const d = item(jbody, u.level >= u.max ? 'done' : '', `${u.name} (ур. ${u.level}/${u.max})`, u.desc);
        if (u.cost != null) {
          const b = el('button', 'btn small', d, `Улучшить: ${u.cost} шестерён`);
          if (s.cogs() < u.cost) b.disabled = true;
          b.addEventListener('click', () => {
            ui.emit('upgrade:buy', u.id);
            renderJournal('upgrades');
          });
        }
      }
    }
  }
  function showNote(n) {
    const body = el('div', 'note', S.note);
    el('h3', '', body, esc(n.title || ''));
    if (n.author || n.date) el('div', 'meta', body, esc([n.author, n.date].filter(Boolean).join(', ')));
    for (const p of n.text || []) el('p', '', body, esc(p));
  }
  scr('note', 'dim');
  const noteBody = el('div', '', S.note);
  btn(S.note, 'Закрыть', () => ui.emit('note:closed'));
  scr('keypad', 'dim');
  el('h1', 'title', S.keypad, 'КОДОВЫЙ ЗАМОК');
  const kHint = el('div', 'sub', S.keypad, '');
  const kd = el('div', 'kd', S.keypad, '');
  const kp = el('div', 'kp', S.keypad);
  let kval = '';
  let kres = null;
  let klen = 4;
  const kfin = (v) => {
    S.keypad.classList.remove('on');
    const f = kres;
    kres = null;
    if (f) f(v);
  };
  for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✕']) {
    const b = el('button', 'btn', kp, k);
    b.addEventListener('click', () => {
      if (ui.snd) ui.snd('ui_key');
      if (k === '✕') return kfin(null);
      if (k === '⌫') kval = kval.slice(0, -1);
      else if (kval.length < klen) kval += k;
      kd.textContent = kval.padEnd(klen, '·');
      if (kval.length === klen) setTimeout(() => kfin(kval), 250);
    });
  }
  scr('death', 'dim');
  el('h1', 'title', S.death, 'ВЫ ПОГИБЛИ');
  el('div', 'sub', S.death, 'Механизмы Гелиополя не прощают ошибок.');
  btn(S.death, 'С контрольной точки', () => ui.emit('restart'));
  btn(S.death, 'В главное меню', () => ui.emit('toMenu'));
  scr('ending');
  const eTitle = el('h1', 'title', S.ending, '');
  const eSub = el('div', 'sub', S.ending, '');
  const eBody = el('div', 'end', S.ending);
  btn(S.ending, 'В главное меню', () => ui.emit('ending:done'));

  const api = {
    loading(p, text) {
      lbar.style.width = Math.round(Math.max(0, Math.min(1, p)) * 100) + '%';
      if (text) ltxt.textContent = text;
    },
    refreshMenu() {
      const has = globalThis.G && globalThis.G.save && globalThis.G.save.has();
      bCont.style.display = has ? 'block' : 'none';
      bQuit.style.display = globalThis.Android ? 'block' : 'none';
    },
    show(name, on) {
      S[name].classList.toggle('on', !!on);
    },
    isOpen(name) {
      return !!(S[name] && S[name].classList.contains('on'));
    },
    openSettings,
    renderJournal,
  };
  ui.snd = (n) => {
    if (globalThis.G && globalThis.G.audio) globalThis.G.audio.play(n, { volume: 0.6 });
  };
  ui.showMenu = () => {
    api.refreshMenu();
    api.show('menu', true);
  };
  ui.hideMenu = () => api.show('menu', false);
  ui.showPause = () => api.show('pause', true);
  ui.hidePause = () => {
    api.show('pause', false);
    api.show('settings', false);
  };
  ui.showJournal = (t) => {
    api.show('pause', false);
    api.show('settings', false);
    api.renderJournal(t || tab);
    api.show('journal', true);
  };
  ui.hideJournal = () => api.show('journal', false);
  ui.showNote = (n) => {
    noteBody.innerHTML = '';
    showNote(n);
    api.show('note', true);
    return new Promise((res) => {
      const off = ui.on('note:closed', () => {
        off();
        api.show('note', false);
        res();
      });
    });
  };
  ui.showKeypad = (o) => {
    kval = '';
    klen = o.length || 4;
    kHint.textContent = o.hint || '';
    kd.textContent = ''.padEnd(klen, '·');
    api.show('keypad', true);
    return new Promise((res) => {
      kres = res;
    });
  };
  ui.showDeath = () => api.show('death', true);
  ui.hideDeath = () => api.show('death', false);
  ui.showEnding = (e) => {
    const s = st();
    eTitle.textContent = e.title || '';
    eSub.textContent = e.subtitle || '';
    eBody.innerHTML = '';
    const paras = [...(e.text || [])];
    for (const v of e.variants || []) {
      if (v.require && !(s && s.flag(v.require))) continue;
      if (v.requireNot && s && s.flag(v.requireNot)) continue;
      paras.push(...(v.text || []));
    }
    for (const p of paras) el('p', '', eBody, esc(p));
    api.show('ending', true);
  };
  ui.showCredits = () => {
    eTitle.textContent = 'МЕДНЫЙ РЕКВИЕМ';
    eSub.textContent = 'Спасибо за игру';
    eBody.innerHTML = '<p>Гелиополь, 1889. История о часовщике, который остановил время.</p><p>Игра создана в OpenCode: Three.js, WebAudio, процедурная графика.</p>';
    api.show('ending', true);
  };
  ui.isOpen = api.isOpen;
  return api;
}

function G_settings() {
  return globalThis.G ? globalThis.G.settings : null;
}
