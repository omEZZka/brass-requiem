
function makeCtx2D(canvas) {
  const store = { fillStyle: '#000', strokeStyle: '#000', globalAlpha: 1, lineWidth: 1, font: '10px serif', textAlign: 'left', textBaseline: 'alphabetic', globalCompositeOperation: 'source-over', shadowBlur: 0, shadowColor: '#000', lineCap: 'butt', lineJoin: 'miter', filter: 'none' };
  const pixels = new Map();
  const imgData = (x, y, w, h) => {
    const key = `${w}x${h}`;
    let d = pixels.get(key);
    if (!d) {
      d = { data: new Uint8ClampedArray(w * h * 4), width: w, height: h };
      pixels.set(key, d);
    }
    return d;
  };
  const grad = { addColorStop() {} };
  const target = {
    canvas,
    fillRect() {},
    strokeRect() {},
    clearRect() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    arc() {},
    arcTo() {},
    ellipse() {},
    rect() {},
    roundRect() {},
    quadraticCurveTo() {},
    bezierCurveTo() {},
    fill() {},
    stroke() {},
    clip() {},
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    scale() {},
    setTransform() {},
    resetTransform() {},
    transform() {},
    setLineDash() {},
    drawImage() {},
    fillText() {},
    strokeText() {},
    createLinearGradient: () => grad,
    createRadialGradient: () => grad,
    createConicGradient: () => grad,
    createPattern: () => null,
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
    getImageData: (x, y, w, h) => imgData(x, y, w, h),
    putImageData() {},
    measureText: (t) => ({ width: String(t).length * 8, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }),
    isPointInPath: () => false,
    getLineDash: () => [],
  };
  return new Proxy(target, {
    get(t, k) {
      if (k in t) return t[k];
      if (k in store) return store[k];
      return undefined;
    },
    set(t, k, v) {
      store[k] = v;
      return true;
    },
  });
}

function makeCanvas(w = 300, h = 150) {
  const canvas = {
    width: w,
    height: h,
    style: {},
    dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    getContext(type) {
      if (type === '2d') {
        if (!canvas._ctx) canvas._ctx = makeCtx2D(canvas);
        return canvas._ctx;
      }
      if (type === 'webgl2' || type === 'webgl') return null;
      return null;
    },
    toDataURL: () => 'data:image/png;base64,',
    addEventListener() {},
    removeEventListener() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, right: canvas.width, bottom: canvas.height, width: canvas.width, height: canvas.height }),
    setAttribute() {},
    getAttribute: () => null,
    appendChild: (c) => c,
    removeChild: (c) => c,
    remove() {},
    focus() {},
    blur() {},
    click() {},
    parentNode: null,
  };
  return canvas;
}

function makeElement(tag) {
  const el = {
    tagName: String(tag).toUpperCase(),
    style: {},
    dataset: {},
    children: [],
    childNodes: [],
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    attributes: {},
    id: '',
    className: '',
    innerHTML: '',
    textContent: '',
    value: '',
    checked: false,
    disabled: false,
    scrollTop: 0,
    scrollHeight: 0,
    clientWidth: 0,
    clientHeight: 0,
    offsetWidth: 0,
    offsetHeight: 0,
    parentNode: null,
    ownerDocument: null,
  };
  const chain = (ret) => () => ret;
  el.appendChild = (c) => {
    el.children.push(c);
    el.childNodes.push(c);
    if (c) c.parentNode = el;
    return c;
  };
  el.append = el.appendChild;
  el.prepend = el.appendChild;
  el.insertBefore = el.appendChild;
  el.removeChild = (c) => {
    el.children = el.children.filter((x) => x !== c);
    el.childNodes = el.childNodes.filter((x) => x !== c);
    return c;
  };
  el.remove = () => {
    if (el.parentNode && el.parentNode.removeChild) el.parentNode.removeChild(el);
  };
  Object.defineProperty(el, 'firstChild', { get: () => el.children[0] });
  Object.defineProperty(el, 'lastChild', { get: () => el.children[el.children.length - 1] });
  el.replaceChildren = () => {};
  el.setAttribute = (k, v) => {
    el.attributes[k] = v;
    if (k === 'id') el.id = v;
    if (k === 'class') el.className = v;
  };
  el.getAttribute = (k) => (k in el.attributes ? el.attributes[k] : null);
  el.removeAttribute = (k) => {
    delete el.attributes[k];
  };
  el.hasAttribute = (k) => k in el.attributes;
  el.addEventListener = () => {};
  el.removeEventListener = () => {};
  el.dispatchEvent = () => true;
  el.querySelector = () => null;
  el.querySelectorAll = () => [];
  el.getElementsByClassName = () => [];
  el.getElementsByTagName = () => [];
  el.closest = () => null;
  el.contains = () => false;
  el.focus = chain(undefined);
  el.blur = chain(undefined);
  el.click = chain(undefined);
  el.scrollIntoView = chain(undefined);
  el.getBoundingClientRect = () => ({ left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0 });
  el.animate = () => ({ cancel() {}, finish() {}, onfinish: null });
  el.setPointerCapture = chain(undefined);
  el.releasePointerCapture = chain(undefined);
  el.cloneNode = () => makeElement(tag);
  if (tag === 'canvas') return Object.assign(makeCanvas(), el);
  if (tag === 'input' || tag === 'textarea') {
    el.select = chain(undefined);
    el.setSelectionRange = chain(undefined);
  }
  return el;
}

export function anyMock() {
  const store = {};
  const fn = function () {};
  return new Proxy(fn, {
    get(t, k) {
      if (k === 'then') return undefined;
      if (k in store) return store[k];
      if (k === 'value' || k === 'currentTime' || k === 'duration') return 0;
      if (k === 'sampleRate') return 44100;
      if (k === 'numberOfChannels') return 2;
      if (k === 'length') return 0;
      if (k === 'state') return 'running';
      if (k === 'buffer') return { getChannelData: () => new Float32Array(1024), length: 1024, sampleRate: 44100, duration: 1024 / 44100 };
      if (k === 'destination') return anyMock();
      if (k === Symbol.toPrimitive) return () => 0;
      return anyMock();
    },
    set(t, k, v) {
      store[k] = v;
      return true;
    },
    apply() {
      return anyMock();
    },
    construct() {
      return anyMock();
    },
  });
}

export function installMockDOM() {
  const g = globalThis;
  if (g.__mockDOM) return g;
  g.__mockDOM = true;

  const byId = new Map();
  const body = makeElement('body');
  const head = makeElement('head');
  const document = {
    body,
    head,
    documentElement: makeElement('html'),
    createElement: (tag) => makeElement(tag),
    createElementNS: (ns, tag) => makeElement(tag),
    createTextNode: (t) => ({ nodeType: 3, textContent: t, parentNode: null }),
    createDocumentFragment: () => makeElement('fragment'),
    getElementById: (id) => {
      if (!byId.has(id)) {
        const el = makeElement('div');
        el.id = id;
        byId.set(id, el);
      }
      return byId.get(id);
    },
    querySelector: (sel) => (sel.startsWith('#') ? document.getElementById(sel.slice(1)) : null),
    querySelectorAll: () => [],
    getElementsByTagName: () => [],
    getElementsByClassName: () => [],
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent: () => true,
    exitPointerLock() {},
    pointerLockElement: null,
    hidden: false,
    visibilityState: 'visible',
    fonts: { ready: Promise.resolve(), load: () => Promise.resolve() },
    cookie: '',
    title: '',
  };
  body.ownerDocument = document;
  document.documentElement.ownerDocument = document;

  const listeners = new Map();
  const storage = new Map();
  const win = {
    document,
    innerWidth: 1280,
    innerHeight: 720,
    outerWidth: 1280,
    outerHeight: 720,
    devicePixelRatio: 1,
    screenX: 0,
    screenY: 0,
    scrollX: 0,
    scrollY: 0,
    location: { href: 'http://localhost/', search: '', hash: '', protocol: 'http:', reload() {} },
    navigator: {
      userAgent: 'node-smoke',
      language: 'ru',
      maxTouchPoints: 0,
      platform: 'linux',
      vibrate() {},
      clipboard: { writeText: () => Promise.resolve() },
      getGamepads: () => [],
    },
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k),
      clear: () => storage.clear(),
      key: (i) => [...storage.keys()][i] ?? null,
      get length() {
        return storage.size;
      },
    },
    sessionStorage: null,
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      const l = listeners.get(type);
      if (!l) return;
      const i = l.indexOf(fn);
      if (i >= 0) l.splice(i, 1);
    },
    dispatchEvent(ev) {
      const l = listeners.get(ev && ev.type);
      if (l) for (const fn of l.slice()) fn(ev);
      return true;
    },
    requestAnimationFrame: (cb) => setTimeout(() => cb(performance.now()), 16),
    cancelAnimationFrame: (id) => clearTimeout(id),
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }),
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    requestPointerLock: () => {},
    exitPointerLock: () => {},
    scrollTo() {},
    alert() {},
    confirm: () => false,
    prompt: () => null,
    open: () => null,
    AudioContext: anyMock(),
    webkitAudioContext: anyMock(),
    OfflineAudioContext: anyMock(),
    Image: function () {
      return makeElement('img');
    },
    HTMLElement: function () {},
    HTMLCanvasElement: function () {},
    Event: function (type) {
      return { type, preventDefault() {}, stopPropagation() {} };
    },
    CustomEvent: function (type, init) {
      return { type, detail: init && init.detail, preventDefault() {}, stopPropagation() {} };
    },
    KeyboardEvent: function (type) {
      return { type, key: '', code: '', preventDefault() {}, stopPropagation() {} };
    },
    MouseEvent: function (type) {
      return { type, clientX: 0, clientY: 0, button: 0, preventDefault() {}, stopPropagation() {} };
    },
    TouchEvent: function (type) {
      return { type, touches: [], preventDefault() {}, stopPropagation() {} };
    },
    PointerEvent: function (type) {
      return { type, clientX: 0, clientY: 0, pointerId: 1, pointerType: 'touch', preventDefault() {}, stopPropagation() {} };
    },
    ResizeObserver: function () {
      return { observe() {}, unobserve() {}, disconnect() {} };
    },
    IntersectionObserver: function () {
      return { observe() {}, unobserve() {}, disconnect() {} };
    },
    fetch: () => Promise.reject(new Error('fetch недоступен в smoke-тесте')),
    XMLHttpRequest: function () {
      return anyMock();
    },
    console,
    performance,
    __listeners: listeners,
  };
  win.window = win;
  win.self = win;
  win.top = win;
  win.globalThis = g;
  win.sessionStorage = win.localStorage;

  const define = (k, v) => {
    try {
      Object.defineProperty(g, k, { value: v, writable: true, configurable: true });
    } catch {
      try {
        g[k] = v;
      } catch {

      }
    }
  };

  g.window = win;
  g.document = document;
  define('navigator', win.navigator);
  define('localStorage', win.localStorage);
  define('sessionStorage', win.localStorage);
  define('location', win.location);
  define('requestAnimationFrame', win.requestAnimationFrame);
  define('cancelAnimationFrame', win.cancelAnimationFrame);
  define('matchMedia', win.matchMedia);
  define('getComputedStyle', win.getComputedStyle);
  define('AudioContext', win.AudioContext);
  define('webkitAudioContext', win.webkitAudioContext);
  define('Image', win.Image);
  define('HTMLElement', win.HTMLElement);
  define('HTMLCanvasElement', win.HTMLCanvasElement);
  define('ResizeObserver', win.ResizeObserver);
  define('IntersectionObserver', win.IntersectionObserver);
  define('requestPointerLock', win.requestPointerLock);
  define('exitPointerLock', win.exitPointerLock);
  define('alert', win.alert);
  define('addEventListener', win.addEventListener);
  define('removeEventListener', win.removeEventListener);
  define('dispatchEvent', win.dispatchEvent);
  define('CustomEvent', win.CustomEvent);
  define('Event', win.Event);
  return g;
}
