import { Game } from './core/engine.js';

const game = new Game(document.getElementById('game'));
game.boot().catch((e) => {
  console.error(e);
  const el = document.getElementById('ui');
  if (el) {
    const pre = document.createElement('pre');
    pre.style.cssText = 'position:fixed;left:8px;bottom:8px;right:8px;z-index:9999;color:#ffb4a0;background:rgba(40,0,0,.85);padding:8px;font:12px monospace;white-space:pre-wrap';
    pre.textContent = `Ошибка запуска: ${(e && e.stack) || e}`;
    el.appendChild(pre);
  }
});
