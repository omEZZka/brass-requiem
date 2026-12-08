import './style.css';
const any = () => new Proxy(function () {}, { get: (t, k) => (k === 'then' ? undefined : any()), apply: () => any(), set: () => true });
export class UI {
  constructor(root) { this.root = root; this.hud = any(); this.dialogue = any(); this.handlers = {}; }
  on(name, fn) { this.handlers[name] = fn; return () => {}; }
  emit(name, p) { if (this.handlers[name]) this.handlers[name](p); }
  setState() {}
  loading() {}
  toast() {}
  banner() {}
  hint() {}
  subtitle() {}
  zoneTitle() {}
  titleCard() { return Promise.resolve(); }
  fade() { return Promise.resolve(); }
  showMenu() {}
  hideMenu() {}
  showPause() {}
  hidePause() {}
  showJournal() {}
  hideJournal() {}
  showNote() { return Promise.resolve(); }
  showKeypad() { return Promise.resolve(null); }
  showDeath() {}
  hideDeath() {}
  showEnding() {}
  showCredits() {}
  setTouch() {}
  trigger(name, p) { this.emit(name, p); }
}
