const SLOT_KEY = 'brass.save.v1';
const CHECKPOINT_KEY = 'brass.checkpoint.v1';

function readJSON(key) {
  try {
    const raw = globalThis.localStorage ? globalThis.localStorage.getItem(key) : null;
    if (!raw) return null;
    const obj = JSON.parse(raw);
    if (!obj || obj.v !== 1) return null;
    return obj;
  } catch {
    return null;
  }
}

function writeJSON(key, data) {
  try {
    if (!globalThis.localStorage) return false;
    globalThis.localStorage.setItem(key, JSON.stringify({ v: 1, t: Date.now(), data }));
    return true;
  } catch (e) {
    console.warn('[save] не удалось записать сохранение:', e && e.message);
    return false;
  }
}

export class SaveSystem {
  has() {
    return readJSON(SLOT_KEY) !== null;
  }

  read() {
    const o = readJSON(SLOT_KEY);
    return o ? o.data : null;
  }

  info() {
    const o = readJSON(SLOT_KEY);
    return o ? { t: o.t, chapter: o.data && o.data.chapter, level: o.data && o.data.level } : null;
  }

  write(data) {
    return writeJSON(SLOT_KEY, data);
  }

  clear() {
    try {
      globalThis.localStorage?.removeItem(SLOT_KEY);
      globalThis.localStorage?.removeItem(CHECKPOINT_KEY);
    } catch {
      /* нечего чистить */
    }
  }

  writeCheckpoint(data) {
    return writeJSON(CHECKPOINT_KEY, data);
  }

  readCheckpoint() {
    const o = readJSON(CHECKPOINT_KEY);
    return o ? o.data : null;
  }

  clearCheckpoint() {
    try {
      globalThis.localStorage?.removeItem(CHECKPOINT_KEY);
    } catch {
      /* нечего чистить */
    }
  }

  exportString() {
    const d = this.read();
    return d ? btoa(unescape(encodeURIComponent(JSON.stringify(d)))) : '';
  }

  importString(str) {
    try {
      const d = JSON.parse(decodeURIComponent(escape(atob(String(str).trim()))));
      if (!d || typeof d !== 'object') return false;
      return this.write(d);
    } catch {
      return false;
    }
  }
}
